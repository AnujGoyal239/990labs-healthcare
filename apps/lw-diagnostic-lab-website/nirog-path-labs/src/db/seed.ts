import { randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";
import { sites } from "../../sites/index.ts";
import type { TestId } from "../../sites/catalogue.ts";
import { hashPassword, sha256 } from "../lib/secrets.ts";
import { addDays, indiaDay } from "../lib/time.ts";
import { slotsForDay } from "../server/slots.ts";
import { priceItems, statusToken } from "../server/bookings.ts";
import type { Db } from "./client.ts";
import { adminUser, booking, bookingItem, rateLimit, site, slot, statusEvent, type Mode, type Status } from "./schema.ts";
import { syncCatalogue } from "./sync.ts";

export const DEMO_PASSWORD = "demo-lab-990";
export const demoEmail = (siteId: string) => `admin@${siteId}.example`;

type Demo = [name: string, age: number, mode: Mode, dayOffset: number, status: Status, tests: TestId[], pack?: string];

/** Fictional people. Phone numbers start with 6000000 so they are easy to spot as made up. */
const demo: Demo[] = [
  ["Demo Asha Kulkarni", 46, "home", 1, "new", ["fbs", "hba1c"]],
  ["Demo Rohan Deshmukh", 33, "home", 1, "new", ["cbc", "vitd"]],
  ["Demo Farida Shaikh", 58, "lab", 1, "new", ["gtt"]],
  ["Demo Vikram Joshi", 61, "home", 2, "new", [], "full"],
  ["Demo Neha Patil", 29, "home", 1, "confirmed", ["thyroid"]],
  ["Demo Suresh Pawar", 52, "lab", 2, "confirmed", ["lipid", "lft"]],
  ["Demo Meera Iyer", 38, "home", 2, "confirmed", [], "vitamin"],
  ["Demo Anil Gaikwad", 67, "home", 0, "collected", ["kft", "urine"]],
  ["Demo Kavita Rao", 41, "lab", -1, "collected", ["cbc", "esr"]],
  ["Demo Imran Khan", 35, "home", -2, "ready", [], "basic"],
  ["Demo Sunita More", 55, "lab", -2, "ready", ["tsh", "vitb12"]],
  ["Demo Prakash Jadhav", 48, "home", 1, "cancelled", ["ptinr"]],
];

const path: Record<Status, Status[]> = {
  new: ["new"], confirmed: ["new", "confirmed"], collected: ["new", "confirmed", "collected"],
  ready: ["new", "confirmed", "collected", "ready"], cancelled: ["new", "cancelled"],
};

/** Clears this app's demo brands and puts the original demo data back. Real client sites are left alone. */
export async function seed(db: Db, now = new Date(), password = DEMO_PASSWORD, list = sites) {
  const demoSites = list.filter((s) => s.demo);
  await db.transaction(async (tx) => {
    // Bookings go first because they point at slots.
    await tx.delete(booking).where(inArray(booking.siteId, demoSites.map((s) => s.id)));
    await tx.delete(rateLimit);
    await tx.delete(site).where(inArray(site.id, demoSites.map((s) => s.id)));
  });
  await syncCatalogue(db, list);
  const passwordHash = await hashPassword(password);

  for (const s of demoSites) {
    const adminId = randomUUID();
    await db.insert(adminUser).values({ id: adminId, siteId: s.id, email: demoEmail(s.id), passwordHash });

    for (const [i, [name, age, mode, offset, status, tests, pack]] of demo.entries()) {
      let day = addDays(indiaDay(now), offset);
      while (!slotsForDay(s, mode, day).length) day = addDays(day, offset < 0 ? -1 : 1);
      const options = slotsForDay(s, mode, day);
      await db.insert(slot).values(options).onConflictDoNothing();
      const chosen = options[i % options.length]!;
      const items = [...tests.map((id) => ({ type: "test" as const, id })), ...(pack ? [{ type: "package" as const, id: pack }] : [])];
      const { lines, fee, total } = await priceItems(db, s, items, mode);
      const area = s.areas[i % s.areas.length]!;
      const created = new Date(Math.min(now.getTime(), chosen.start.getTime()) - (12 - i) * 3_600_000 - 3_600_000);
      const id = randomUUID();
      const key = randomUUID();
      await db.insert(booking).values({
        id, siteId: s.id, publicId: `${s.bookingPrefix}-DEMO${String(i + 1).padStart(2, "0")}`,
        accessTokenHash: sha256(statusToken(s.id, key)), idempotencyKey: key, requestHash: "seed",
        patientName: name, patientAge: age, patientMobile: `60000000${String(i + 1).padStart(2, "0")}`,
        mode, address: mode === "home" ? `Flat ${i + 1}, Demo Building, ${area.name}` : null, pin: mode === "home" ? area.pin : null,
        slotId: chosen.id, collectionFee: fee, total, status, consentAt: created, createdAt: created,
      });
      await db.insert(bookingItem).values(lines.map((l) => ({ bookingId: id, ...l })));
      await db.insert(statusEvent).values(
        path[status].map((st, n) => ({ bookingId: id, oldStatus: path[status][n - 1] ?? null, newStatus: st, adminId: n ? adminId : null, createdAt: new Date(created.getTime() + n * 900_000) })),
      );
    }
  }
}
