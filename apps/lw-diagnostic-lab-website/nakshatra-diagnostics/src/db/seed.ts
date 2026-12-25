import { randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";
import { sites } from "../../sites/index.ts";
import type { TestId } from "../../sites/catalogue.ts";
import { hashPassword, sha256 } from "@990labs/core/lib/secrets";
import { addDays, indiaDay } from "@990labs/core/lib/time";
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

/** Made-up regular patients. Some come back, so the admin has history to show. */
const regulars: [name: string, age: number][] = [
  ["Demo Lata Bhosale", 63], ["Demo Ganesh Chavan", 49], ["Demo Ritu Malhotra", 31], ["Demo Yusuf Qureshi", 57], ["Demo Pooja Nair", 27],
  ["Demo Manoj Thakur", 44], ["Demo Shobha Kale", 70], ["Demo Arjun Reddy", 36], ["Demo Nisha Verma", 40], ["Demo Dinesh Gokhale", 66],
  ["Demo Zoya Ansari", 24], ["Demo Harish Salvi", 53], ["Demo Geeta Mane", 59], ["Demo Kunal Shah", 34], ["Demo Rekha Dixit", 47],
];
const baskets: { tests: TestId[]; pack?: string }[] = [
  { tests: ["cbc"] }, { tests: ["fbs", "hba1c"] }, { tests: [], pack: "full" }, { tests: ["thyroid"] }, { tests: ["cbc", "urine"] }, { tests: [], pack: "sugar" },
  { tests: ["lipid", "cbc"] }, { tests: ["vitd", "vitb12"] }, { tests: ["fbs"] }, { tests: [], pack: "basic" }, { tests: ["kft", "lft"] },
];
/** Visits per day, repeated each week. */
const rhythm = [2, 1, 3, 1, 2, 0, 2];

function history(): Demo[] {
  const rows: Demo[] = [];
  for (let ago = 60; ago >= -6; ago--)
    for (let k = 0; k < (ago === 0 ? 5 : rhythm[ago < 0 ? -ago : ago % 7]!); k++) {
      const n = rows.length;
      const [name, age] = regulars[(n * 7) % regulars.length]!;
      const { tests, pack } = baskets[(n * 4) % baskets.length]!;
      const status: Status = ago < 0 ? "confirmed" : ago === 0 ? (k < 2 ? "collected" : "confirmed") : n % 13 === 5 ? "cancelled" : "ready";
      rows.push([name, age, n % 3 ? "home" : "lab", -ago, status, tests, pack]);
    }
  return rows;
}
export const DEMO_BOOKINGS = demo.length + history().length;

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

    const slots = new Map<string, typeof slot.$inferInsert>();
    const bookings: (typeof booking.$inferInsert)[] = [];
    const items: (typeof bookingItem.$inferInsert)[] = [];
    const events: (typeof statusEvent.$inferInsert)[] = [];
    const taken = new Map<string, number>();
    const rows = [...demo, ...history()];
    for (const [i, [name, age, mode, offset, status, tests, pack]] of rows.entries()) {
      let day = addDays(indiaDay(now), offset);
      while (!slotsForDay(s, mode, day).length) day = addDays(day, offset < 0 ? -1 : 1);
      const options = slotsForDay(s, mode, day);
      // The next time that still has a place. Demo data never overbooks.
      const chosen = options.map((_, n) => options[(i + n) % options.length]!).find((o) => (taken.get(o.id) ?? 0) < o.capacity);
      if (!chosen) continue;
      if (status !== "cancelled") taken.set(chosen.id, (taken.get(chosen.id) ?? 0) + 1);
      slots.set(chosen.id, chosen);
      const chosenItems = [...tests.map((id) => ({ type: "test" as const, id })), ...(pack ? [{ type: "package" as const, id: pack }] : [])];
      const { lines, fee, total } = await priceItems(db, s, chosenItems, mode);
      const area = s.areas[i % s.areas.length]!;
      const created = new Date(Math.min(now.getTime(), chosen.start.getTime()) - (12 - Math.min(i, 11)) * 3_600_000 - (i < 12 ? 1 : 14) * 3_600_000);
      const id = randomUUID();
      const key = randomUUID();
      const person = i < demo.length ? i + 1 : 20 + regulars.findIndex((r) => r[0] === name);
      bookings.push({
        id, siteId: s.id, publicId: `${s.bookingPrefix}-DEMO${String(i + 1).padStart(2, "0")}`,
        accessTokenHash: sha256(statusToken(s.id, key)), idempotencyKey: key, requestHash: "seed",
        patientName: name, patientAge: age, patientMobile: `60000000${String(person).padStart(2, "0")}`,
        mode, address: mode === "home" ? `Flat ${i + 1}, Demo Building, ${area.name}` : null, pin: mode === "home" ? area.pin : null,
        slotId: chosen.id, collectionFee: fee, total, status, consentAt: created, createdAt: created,
      });
      items.push(...lines.map((l) => ({ bookingId: id, ...l })));
      events.push(...path[status].map((st, n) => ({ bookingId: id, oldStatus: path[status][n - 1] ?? null, newStatus: st, adminId: n ? adminId : null, createdAt: new Date(created.getTime() + n * 900_000) })));
    }
    await db.insert(slot).values([...slots.values()]).onConflictDoNothing();
    await db.insert(booking).values(bookings);
    await db.insert(bookingItem).values(items);
    await db.insert(statusEvent).values(events);
  }
}
