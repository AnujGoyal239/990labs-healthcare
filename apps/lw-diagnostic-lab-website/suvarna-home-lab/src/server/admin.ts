import { and, asc, count, desc, eq, gt, gte, ilike, inArray, lt, ne, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "../db/client.ts";
import { adminSession, adminUser, booking, bookingItem, slot, statusEvent, type Status } from "../db/schema.ts";
import { checkPassword, hashPassword, randomToken, sha256 } from "../lib/secrets.ts";
import { canChange } from "../lib/status.ts";
import { addDays, indiaDay, indiaTime } from "../lib/time.ts";
import { statusToken } from "./bookings.ts";

export const SESSION_HOURS = 12;
export interface Admin { id: string; email: string; siteId: string }

let dummy: Promise<string> | undefined;

/** Unknown emails take as long as wrong passwords, so nobody can test which emails exist. */
export async function login(db: Db, siteId: string, email: string, password: string, now = new Date()): Promise<string | null> {
  const [user] = await db.select().from(adminUser).where(and(eq(adminUser.siteId, siteId), eq(adminUser.email, email.trim().toLowerCase())));
  dummy ??= hashPassword("no such user");
  const ok = await checkPassword(password, user?.passwordHash ?? (await dummy));
  if (!user || !ok) return null;
  const token = randomToken();
  await db.delete(adminSession).where(lt(adminSession.expiresAt, now));
  await db.insert(adminSession).values({ tokenHash: sha256(token), siteId, adminId: user.id, expiresAt: new Date(now.getTime() + SESSION_HOURS * 3_600_000) });
  return token;
}

export async function adminFromToken(db: Db, siteId: string, token: string | undefined, now = new Date()): Promise<Admin | null> {
  if (!token) return null;
  const [row] = await db
    .select({ id: adminUser.id, email: adminUser.email, siteId: adminUser.siteId })
    .from(adminSession)
    .innerJoin(adminUser, eq(adminUser.id, adminSession.adminId))
    .where(and(eq(adminSession.tokenHash, sha256(token)), eq(adminSession.siteId, siteId), eq(adminUser.siteId, siteId), gt(adminSession.expiresAt, now)));
  return row ?? null;
}

export const logout = (db: Db, token: string) => db.delete(adminSession).where(eq(adminSession.tokenHash, sha256(token)));

export const filterSchema = z.object({
  q: z.string().trim().max(80).default(""),
  date: z.union([z.literal(""), z.iso.date()]).default(""),
  status: z.enum(["", "new", "confirmed", "collected", "ready", "cancelled"]).default(""),
  mode: z.enum(["", "home", "lab"]).default(""),
  limit: z.number().int().min(1).max(500).default(50),
});
export type Filter = z.output<typeof filterSchema>;
export const noFilter: Filter = { q: "", date: "", status: "", mode: "", limit: 50 };

const dayRange = (day: string) => [gte(slot.start, indiaTime(day, "00:00")), lt(slot.start, indiaTime(addDays(day, 1), "00:00"))];

export async function listBookings(db: Db, siteId: string, f: Filter, now = new Date()) {
  const where: (SQL | undefined)[] = [eq(booking.siteId, siteId)];
  if (f.status) where.push(eq(booking.status, f.status));
  if (f.mode) where.push(eq(booking.mode, f.mode));
  if (f.date) where.push(...dayRange(f.date));
  if (f.q) {
    const like = (v: string) => `%${v.replace(/[\\%_]/g, "\\$&")}%`;
    const digits = f.q.replace(/[\s-]/g, "").replace(/^\+91/, "");
    where.push(or(ilike(booking.patientName, like(f.q)), ilike(booking.publicId, like(f.q)), /^\d{3,}$/.test(digits) ? ilike(booking.patientMobile, like(digits)) : undefined));
  }
  const today = indiaDay(now);
  const visit = and(eq(booking.siteId, siteId), ...dayRange(today), ne(booking.status, "cancelled"));

  const [rows, [matches], [visits], [homes], [fresh]] = await Promise.all([
    db.select({
      id: booking.id, publicId: booking.publicId, name: booking.patientName, mobile: booking.patientMobile, mode: booking.mode, pin: booking.pin,
      status: booking.status, total: booking.total, start: slot.start, end: slot.end, createdAt: booking.createdAt,
      items: sql<string>`(select string_agg(${bookingItem.name}, ', ' order by ${bookingItem.name}) from ${bookingItem} where ${bookingItem.bookingId} = ${booking.id})`,
    }).from(booking).innerJoin(slot, eq(slot.id, booking.slotId)).where(and(...where)).orderBy(desc(booking.createdAt), desc(booking.id)).limit(f.limit),
    db.select({ n: count() }).from(booking).innerJoin(slot, eq(slot.id, booking.slotId)).where(and(...where)),
    db.select({ n: count() }).from(booking).innerJoin(slot, eq(slot.id, booking.slotId)).where(visit),
    db.select({ n: count() }).from(booking).innerJoin(slot, eq(slot.id, booking.slotId)).where(and(visit, eq(booking.mode, "home"))),
    db.select({ n: count() }).from(booking).where(and(eq(booking.siteId, siteId), eq(booking.status, "new"))),
  ]);
  return {
    rows: rows.map((r) => ({ ...r, start: r.start.toISOString(), end: r.end.toISOString(), createdAt: r.createdAt.toISOString() })),
    matches: matches?.n ?? 0, today, summary: { today: visits?.n ?? 0, home: homes?.n ?? 0, new: fresh?.n ?? 0 },
  };
}
export type BookingList = Awaited<ReturnType<typeof listBookings>>;

export async function bookingDetail(db: Db, siteId: string, id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const [b] = await db
    .select({
      id: booking.id, publicId: booking.publicId, name: booking.patientName, age: booking.patientAge, mobile: booking.patientMobile, mode: booking.mode,
      address: booking.address, pin: booking.pin, status: booking.status, total: booking.total, fee: booking.collectionFee, note: booking.internalNote, slotId: booking.slotId, key: booking.idempotencyKey,
      createdAt: booking.createdAt, consentAt: booking.consentAt, start: slot.start, end: slot.end,
    })
    .from(booking).innerJoin(slot, eq(slot.id, booking.slotId))
    .where(and(eq(booking.id, id), eq(booking.siteId, siteId)));
  if (!b) return null;
  const [items, events] = await Promise.all([
    db.select().from(bookingItem).where(inArray(bookingItem.bookingId, [b.id])),
    db.select({ id: statusEvent.id, status: statusEvent.newStatus, note: statusEvent.note, at: statusEvent.createdAt, by: adminUser.email })
      .from(statusEvent).leftJoin(adminUser, eq(adminUser.id, statusEvent.adminId)).where(eq(statusEvent.bookingId, b.id)).orderBy(asc(statusEvent.id)),
  ]);
  const { key, ...rest } = b;
  // Staff can send the patient their private status link again.
  return { ...rest, patientPath: `/booking/${statusToken(siteId, key)}`, items, events };
}

/** `from` is what the staff member saw. If a colleague changed it first, nothing is overwritten. */
export async function changeStatus(db: Db, admin: Admin, id: string, from: Status, to: Status, now = new Date()): Promise<"ok" | "missing" | "changed" | "not_allowed"> {
  if (!z.uuid().safeParse(id).success) return "missing";
  return db.transaction(async (tx) => {
    const mine = and(eq(booking.id, id), eq(booking.siteId, admin.siteId));
    const [row] = await tx.select({ status: booking.status }).from(booking).where(mine).for("update");
    if (!row) return "missing";
    if (row.status !== from) return "changed";
    if (!canChange(from, to)) return "not_allowed";
    await tx.update(booking).set({ status: to }).where(mine);
    await tx.insert(statusEvent).values({ bookingId: id, oldStatus: from, newStatus: to, adminId: admin.id, createdAt: now });
    return "ok";
  });
}

export async function saveNote(db: Db, admin: Admin, id: string, note: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  const done = await db.update(booking).set({ internalNote: note }).where(and(eq(booking.id, id), eq(booking.siteId, admin.siteId))).returning({ id: booking.id });
  return done.length === 1;
}
