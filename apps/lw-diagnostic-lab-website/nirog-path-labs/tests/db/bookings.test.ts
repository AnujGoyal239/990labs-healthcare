import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { brand } from "../../sites/index.ts";
import { connect, type Connection } from "../../src/db/client.ts";
import { booking, bookingItem, slot, statusEvent, test as testTable } from "../../src/db/schema.ts";
import { DEMO_BOOKINGS, seed } from "../../src/db/seed.ts";
import { syncCatalogue } from "../../src/db/sync.ts";
import { createBooking, getBookingByToken } from "../../src/server/bookings.ts";
import { allow } from "@990labs/core/server/rate-limit";
import { getAvailability } from "../../src/server/slots.ts";
import { homeRequest, openSlot, other } from "../helpers.ts";

let c: Connection;
beforeAll(async () => { c = await connect(); await syncCatalogue(c.db, [brand, other]); });
afterAll(() => c.close());

describe("createBooking", () => {
  it("adds item prices and the collection fee on the server", async () => {
    const r = await createBooking(c.db, brand, homeRequest(await openSlot(c.db, "home")));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const b = (await getBookingByToken(c.db, brand.id, r.token))!;
    expect(b.fee).toBe(brand.collectionFee * 100);
    expect(b.total).toBe((brand.prices.cbc + brand.prices.fbs + brand.collectionFee) * 100);
    expect(b.items).toHaveLength(2);
    expect(b.status).toBe("new");
    expect(r.publicId).toMatch(new RegExp(`^${brand.bookingPrefix}-[A-Z2-9]{6}$`));
  });

  it("charges no collection fee for a lab visit", async () => {
    const r = await createBooking(c.db, brand, { ...homeRequest(await openSlot(c.db, "lab")), mode: "lab", items: [{ type: "package", id: "basic" }] } as never);
    expect(r.ok && (await getBookingByToken(c.db, brand.id, r.token))!.total).toBe(brand.packages.find((p) => p.id === "basic")!.price * 100);
  });

  it("keeps the booked price after the config price changes", async () => {
    const r = await createBooking(c.db, brand, homeRequest(await openSlot(c.db, "home", brand, 1)));
    await c.db.update(testTable).set({ price: 99900 }).where(eq(testTable.id, "cbc"));
    if (!r.ok) throw new Error();
    const b = (await getBookingByToken(c.db, brand.id, r.token))!;
    expect(b.items.find((i) => i.itemId === "cbc")!.price).toBe(brand.prices.cbc * 100);
    await syncCatalogue(c.db);
  });

  it("saves one booking when the same request repeats", async () => {
    const req = homeRequest(await openSlot(c.db, "home", brand, 2));
    const all = await Promise.all([1, 2, 3].map(() => createBooking(c.db, brand, req)));
    expect(new Set(all.map((r) => r.ok && r.token)).size).toBe(1);
    expect(await c.db.select().from(booking).where(eq(booking.idempotencyKey, req.key))).toHaveLength(1);
  });

  it("does not hide changed details behind a repeated key", async () => {
    const req = homeRequest(await openSlot(c.db, "home", brand, 2));
    await createBooking(c.db, brand, req);
    expect(await createBooking(c.db, brand, { ...req, name: "Someone Else" })).toMatchObject({ ok: false, problem: "already_saved" });
  });

  it.each([
    ["unserved PIN code", { pin: "400001" }, "pin"],
    ["lab-only test at home", { items: [{ type: "test", id: "gtt" }] }, "home_not_allowed"],
    ["unknown test", { items: [{ type: "test", id: "nope" }] }, "items"],
    ["same test twice", { items: [{ type: "test", id: "cbc" }, { type: "test", id: "cbc" }] }, "items"],
    ["test already in the package", { items: [{ type: "test", id: "cbc" }, { type: "package", id: "basic" }] }, "items"],
    ["unknown slot", { slotId: "no.such.slot" }, "slot_closed"],
  ])("refuses: %s", async (_n, extra, problem) => {
    expect(await createBooking(c.db, brand, homeRequest(await openSlot(c.db, "home", brand, 3), extra))).toMatchObject({ ok: false, problem });
  });

  it("refuses a past slot and another brand's slot", async () => {
    const start = new Date(Date.now() - 3_600_000);
    await c.db.insert(slot).values({ id: "past", siteId: brand.id, mode: "home", start, end: new Date(), capacity: 5 });
    expect(await createBooking(c.db, brand, homeRequest("past"))).toMatchObject({ problem: "slot_closed" });
    expect(await createBooking(c.db, brand, homeRequest(await openSlot(c.db, "home", other)))).toMatchObject({ problem: "slot_closed" });
  });

  it("shows a full slot as full, and opens it again after a cancellation", async () => {
    const id = await openSlot(c.db, "home", brand, 8);
    for (let i = 0; i < 3; i++) expect((await createBooking(c.db, brand, homeRequest(id))).ok).toBe(true);
    expect(await createBooking(c.db, brand, homeRequest(id))).toMatchObject({ problem: "slot_full" });
    const state = async () => (await getAvailability(c.db, brand, "home")).flatMap((d) => d.slots).find((s) => s.id === id)!.state;
    expect(await state()).toBe("full");
    const [one] = await c.db.select().from(booking).where(eq(booking.slotId, id));
    await c.db.update(booking).set({ status: "cancelled" }).where(eq(booking.id, one!.id));
    expect(await state()).toBe("open");
  });

  it("does not open a booking from another brand", async () => {
    const r = await createBooking(c.db, brand, homeRequest(await openSlot(c.db, "home", brand, 4)));
    if (!r.ok) throw new Error();
    expect(await getBookingByToken(c.db, other.id, r.token)).toBeNull();
    expect(await getBookingByToken(c.db, brand.id, "guess")).toBeNull();
  });
});

it("rate limit blocks after the maximum and resets later", async () => {
  const now = new Date();
  for (let i = 0; i < 3; i++) expect(await allow(c.db, "t", "ip", 3, 10, now)).toBe(true);
  expect(await allow(c.db, "t", "ip", 3, 10, now)).toBe(false);
  expect(await allow(c.db, "t", "other", 3, 10, now)).toBe(true);
  expect(await allow(c.db, "t", "ip", 3, 10, new Date(now.getTime() + 11 * 60_000))).toBe(true);
});

it("seed can run twice, covers every status and never overbooks a time", async () => {
  await seed(c.db);
  await seed(c.db);
  const rows = await c.db.select().from(booking).where(eq(booking.siteId, brand.id));
  expect(rows).toHaveLength(DEMO_BOOKINGS);
  const perSlot = Map.groupBy(rows.filter((r) => r.status !== "cancelled"), (r) => r.slotId);
  for (const s of await c.db.select().from(slot)) expect(perSlot.get(s.id)?.length ?? 0).toBeLessThanOrEqual(s.capacity);
  expect(new Set(rows.map((r) => r.status)).size).toBe(5);
  const items = await c.db.select().from(bookingItem);
  for (const r of rows) expect(items.filter((i) => i.bookingId === r.id).reduce((n, i) => n + i.price, r.collectionFee)).toBe(r.total);
  expect((await c.db.select().from(statusEvent)).length).toBeGreaterThan(12);
});
