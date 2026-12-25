import { randomInt, randomUUID } from "node:crypto";
import { and, asc, eq, inArray, ne, sql } from "drizzle-orm";
import type { SiteConfig } from "../../sites/types.ts";
import type { Db } from "../db/client.ts";
import { booking, bookingItem, slot, statusEvent, test, testPackage } from "../db/schema.ts";
import { paise } from "../db/sync.ts";
import type { BookingRequest } from "../lib/booking-schema.ts";
import { keyed, sha256 } from "../lib/secrets.ts";
import { stillBookable } from "./slots.ts";

export type BookingProblem = "slot_full" | "slot_closed" | "pin" | "home_not_allowed" | "items" | "already_saved";

export type BookingResult =
  | { ok: true; token: string; publicId: string; repeated: boolean }
  | { ok: false; problem: BookingProblem; message: string; token?: string };

const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const readableId = (prefix: string) => `${prefix}-` + Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join("");

/** The same request always gets the same link, so a retry can be answered safely. */
export const statusToken = (siteId: string, key: string) => keyed("status-link", `${siteId}\n${key}`);

class Refuse extends Error {
  problem: BookingProblem;
  constructor(problem: BookingProblem, message: string) {
    super(message);
    this.problem = problem;
  }
}

/** Looks up current prices and checks the chosen items. The browser's prices are never used. */
export async function priceItems(db: Db, site: SiteConfig, items: BookingRequest["items"], mode: "home" | "lab") {
  const seen = new Set(items.map((i) => `${i.type}:${i.id}`));
  if (seen.size !== items.length) throw new Refuse("items", "A test is listed twice. Remove one and try again.");
  const [tests, packages] = await Promise.all([
    db.select().from(test).where(eq(test.siteId, site.id)),
    db.select().from(testPackage).where(eq(testPackage.siteId, site.id)),
  ]);
  const testById = new Map(tests.map((t) => [t.id, t]));
  const packById = new Map(packages.map((p) => [p.id, p]));
  const inPackages = new Set(items.filter((i) => i.type === "package").flatMap((i) => packById.get(i.id)?.testIds ?? []));

  const lines = items.map((i) => {
    const row = i.type === "test" ? testById.get(i.id) : packById.get(i.id);
    if (!row) throw new Refuse("items", "One of these tests is no longer offered. Choose your tests again.");
    if (i.type === "test" && inPackages.has(i.id)) throw new Refuse("items", `${row.name} is already in your package. Remove it so you do not pay twice.`);
    return { itemType: i.type, itemId: i.id, name: row.name, price: row.price };
  });

  if (mode === "home") {
    const all = items.flatMap((i) => (i.type === "test" ? [i.id] : packById.get(i.id)!.testIds));
    const labOnly = all.map((id) => testById.get(id)).find((t) => t && !t.homeAllowed);
    if (labOnly) throw new Refuse("home_not_allowed", `${labOnly.name} can only be done at the lab. Choose a lab visit or remove this test.`);
  }
  const fee = mode === "home" ? paise(site.collectionFee) : 0;
  return { lines, fee, total: lines.reduce((n, l) => n + l.price, 0) + fee };
}

const uniqueError = (e: unknown): string | null => {
  for (let x = e as { code?: string; constraint?: string; cause?: unknown } | undefined; x; x = x.cause as typeof x)
    if (x.code === "23505") return x.constraint ?? "";
  return null;
};

/** Give `adminId` when staff book for a patient by phone or at the desk. */
export async function createBooking(db: Db, site: SiteConfig, input: BookingRequest, now = new Date(), adminId: string | null = null): Promise<BookingResult> {
  const token = statusToken(site.id, input.key);
  const requestHash = sha256(JSON.stringify(input));

  const findRepeat = async (on: Db): Promise<BookingResult | null> => {
    const [old] = await on
      .select({ publicId: booking.publicId, requestHash: booking.requestHash })
      .from(booking)
      .where(and(eq(booking.siteId, site.id), eq(booking.idempotencyKey, input.key)));
    if (!old) return null;
    return old.requestHash === requestHash
      ? { ok: true, token, publicId: old.publicId, repeated: true }
      : { ok: false, problem: "already_saved", token, message: "Your first request was already saved. Open that booking, or call the lab to change it." };
  };

  for (let attempt = 0; ; attempt++) {
    try {
      return await db.transaction(async (tx) => {
        // Locking the slot makes requests for the same time wait for each other.
        const [chosen] = await tx
          .select().from(slot)
          .where(and(eq(slot.id, input.slotId), eq(slot.siteId, site.id), eq(slot.mode, input.mode)))
          .for("update");

        const repeat = await findRepeat(tx as unknown as Db);
        if (repeat) return repeat;

        if (!chosen || chosen.closed || !stillBookable(site, chosen, adminId !== null, now))
          throw new Refuse("slot_closed", "This time has passed or is no longer offered. Choose another time.");
        if (input.mode === "home" && !site.areas.some((a) => a.pin === input.pin))
          throw new Refuse("pin", "Home collection does not cover this PIN code yet. Choose a lab visit instead.");

        const { lines, fee, total } = await priceItems(tx as unknown as Db, site, input.items, input.mode);

        const [used] = await tx
          .select({ n: sql<number>`count(*)::int` })
          .from(booking)
          .where(and(eq(booking.siteId, site.id), eq(booking.slotId, chosen.id), ne(booking.status, "cancelled")));
        if ((used?.n ?? 0) >= chosen.capacity)
          throw new Refuse("slot_full", "Someone just took the last place at this time. Choose another time.");

        const id = randomUUID();
        const publicId = readableId(site.bookingPrefix);
        await tx.insert(booking).values({
          id, siteId: site.id, publicId, accessTokenHash: sha256(token), idempotencyKey: input.key, requestHash,
          patientName: input.name, patientAge: Number(input.age), patientMobile: input.mobile,
          mode: input.mode, address: input.mode === "home" ? input.address : null, pin: input.mode === "home" ? input.pin : null,
          slotId: chosen.id, collectionFee: fee, total, status: "new", consentAt: now, createdAt: now,
        });
        await tx.insert(bookingItem).values(lines.map((l) => ({ bookingId: id, ...l })));
        await tx.insert(statusEvent).values({ bookingId: id, oldStatus: null, newStatus: "new", adminId, createdAt: now });
        return { ok: true as const, token, publicId, repeated: false };
      });
    } catch (e) {
      if (e instanceof Refuse) return { ok: false, problem: e.problem, message: e.message };
      if (uniqueError(e) === null) throw e;
      const repeat = await findRepeat(db);
      if (repeat) return repeat;
      if (attempt >= 4) throw e; // Otherwise the readable ID clashed: try a new one.
    }
  }
}

/** Finds a booking by its private link. Phone and address are left out on purpose. */
export async function getBookingByToken(db: Db, siteId: string, token: string) {
  const [row] = await db
    .select({
      id: booking.id, publicId: booking.publicId, name: booking.patientName, mode: booking.mode, status: booking.status,
      total: booking.total, fee: booking.collectionFee, start: slot.start, end: slot.end,
    })
    .from(booking)
    .innerJoin(slot, eq(slot.id, booking.slotId))
    .where(and(eq(booking.siteId, siteId), eq(booking.accessTokenHash, sha256(token))));
  if (!row) return null;
  const [items, events] = await Promise.all([
    db.select().from(bookingItem).where(inArray(bookingItem.bookingId, [row.id])),
    db.select({ status: statusEvent.newStatus, at: statusEvent.createdAt }).from(statusEvent).where(eq(statusEvent.bookingId, row.id)).orderBy(asc(statusEvent.id)),
  ]);
  return { ...row, items, events };
}
