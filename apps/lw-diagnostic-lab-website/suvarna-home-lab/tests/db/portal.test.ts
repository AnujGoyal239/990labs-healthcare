import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import { brand } from "../../sites/index.ts";
import { connect, type Connection } from "../../src/db/client.ts";
import { booking, slot, statusEvent } from "../../src/db/schema.ts";
import { DEMO_BOOKINGS, DEMO_PASSWORD, demoEmail, seed } from "../../src/db/seed.ts";
import { indiaDay } from "@990labs/core/lib/time";
import { addStaff, adminFromToken, changePassword, listStaff, login, removeStaff, type Admin } from "@990labs/core/server/auth";
import { bookingDetail } from "../../src/server/admin.ts";
import { createBooking, getBookingByToken } from "../../src/server/bookings.ts";
import { dashboard, daySchedule, insights, listPatients, moveBooking, patientDetail, setClosed } from "../../src/server/portal.ts";
import { getAvailability, slotsForDay } from "../../src/server/slots.ts";
import { homeRequest, openSlot, other } from "../helpers.ts";

let c: Connection;
let staff: Admin;
let stranger: Admin;
const signIn = async (site: string, email = demoEmail(site), password = DEMO_PASSWORD) => (await adminFromToken(c.db, site, (await login(c.db, site, email, password))!))!;
beforeAll(async () => { c = await connect(); await seed(c.db, new Date(), DEMO_PASSWORD, [brand, other]); staff = await signIn(brand.id); stranger = await signIn(other.id); });
afterAll(() => c.close());

const book = async (slotId: string, extra = {}) => {
  const r = await createBooking(c.db, brand, homeRequest(slotId, extra));
  if (!r.ok) throw new Error(r.message);
  return { ...r, row: (await c.db.select().from(booking).where(eq(booking.publicId, r.publicId)))[0]! };
};
const state = async (id: string) => (await getAvailability(c.db, brand, "home")).flatMap((d) => d.slots).find((s) => s.id === id)?.state;

it("moves a booking, frees the old time, records it and tells the patient's page", async () => {
  const [from, to] = [await openSlot(c.db, "home", brand, 14), await openSlot(c.db, "home", brand, 16)];
  await c.db.update(slot).set({ capacity: 1 }).where(eq(slot.id, to));
  const [a, b] = [await book(from), await book(from)];
  expect(await moveBooking(c.db, other, stranger, a.row.id, to)).toBe("missing");
  expect(await moveBooking(c.db, brand, staff, a.row.id, to)).toBe("ok");
  expect(await moveBooking(c.db, brand, staff, a.row.id, to)).toBe("ok");
  expect(await moveBooking(c.db, brand, staff, b.row.id, to)).toBe("full");
  expect((await getBookingByToken(c.db, brand.id, a.token))!.start.toISOString().slice(0, 16)).toBe(to.slice(-16));
  const d = (await bookingDetail(c.db, brand.id, a.row.id))!;
  expect(d.events.map((e) => e.note).filter(Boolean)).toHaveLength(1);
  expect(d.events.at(-1)).toMatchObject({ by: staff.email, status: "new" });
  expect(d.patientPath).toBe(`/booking/${a.token}`);
});

it("does not move to a lab time, an unknown time, or after the sample is taken", async () => {
  const { row } = await book(await openSlot(c.db, "home", brand, 15));
  expect(await moveBooking(c.db, brand, staff, row.id, await openSlot(c.db, "lab", brand, 3))).toBe("closed");
  expect(await moveBooking(c.db, brand, staff, row.id, "nope")).toBe("closed");
  await c.db.update(booking).set({ status: "collected" }).where(eq(booking.id, row.id));
  expect(await moveBooking(c.db, brand, staff, row.id, await openSlot(c.db, "home", brand, 17))).toBe("not_allowed");
});

it("a closed time takes no new bookings until it is opened again", async () => {
  const id = await openSlot(c.db, "home", brand, 20);
  const day = indiaDay(new Date(id.slice(-16) + "Z"));
  expect(await setClosed(c.db, other, day, id, true)).toBe(false);
  expect(await setClosed(c.db, brand, day, id, true)).toBe(true);
  expect(await state(id)).toBe("closed");
  expect(await createBooking(c.db, brand, homeRequest(id))).toMatchObject({ problem: "slot_closed" });
  expect(await createBooking(c.db, brand, homeRequest(id), new Date(), staff.id)).toMatchObject({ problem: "slot_closed" });
  expect((await daySchedule(c.db, brand, day)).home.find((s) => s.id === id)!.closed).toBe(true);
  expect(await setClosed(c.db, brand, day, id, false)).toBe(true);
  expect(await state(id)).toBe("open");
  expect(await setClosed(c.db, brand, "2020-01-01", slotsForDay(brand, "home", "2020-01-01")[0]!.id, true)).toBe(false);
});

it("staff can book a walk-in for a time that has started, but patients cannot", async () => {
  const [s] = slotsForDay(brand, "home", indiaDay(new Date(Date.now() + 3 * 86_400_000)));
  await getAvailability(c.db, brand, "home");
  const during = new Date(s!.start.getTime() + 60_000);
  expect(await createBooking(c.db, brand, homeRequest(s!.id), during)).toMatchObject({ problem: "slot_closed" });
  const r = await createBooking(c.db, brand, homeRequest(s!.id), during, staff.id);
  expect(r.ok).toBe(true);
  const [row] = await c.db.select().from(booking).where(eq(booking.publicId, r.ok ? r.publicId : ""));
  expect((await c.db.select().from(statusEvent).where(eq(statusEvent.bookingId, row!.id)))[0]!.adminId).toBe(staff.id);
  expect(await createBooking(c.db, brand, homeRequest(s!.id), new Date(s!.end.getTime() + 1), staff.id)).toMatchObject({ problem: "slot_closed" });
});

it("groups patients by name and phone, only inside one lab", async () => {
  const slotId = await openSlot(c.db, "home", brand, 24);
  const mine = await book(slotId, { name: "Family One", mobile: "6111111111" });
  await book(slotId, { name: "family one ", mobile: "6111111111" });
  await book(await openSlot(c.db, "home", brand, 25), { name: "Family Two", mobile: "6111111111" });
  const found = await listPatients(c.db, brand.id, "+91 61111 11111");
  expect(found.rows.map((r) => [r.name.toLowerCase().trim(), r.visits]).sort()).toEqual([["family one", 2], ["family two", 1]]);
  expect((await listPatients(c.db, other.id, "6111111111")).matches).toBe(0);
  expect(await patientDetail(c.db, other.id, mine.row.id)).toBeNull();
  expect(await patientDetail(c.db, brand.id, "nope")).toBeNull();
  const p = (await patientDetail(c.db, brand.id, mine.row.id))!;
  expect(p.visits).toHaveLength(2);
  expect(p.family.map((f) => f.name)).toEqual(["Family Two"]);
});

it("the dashboard and insights add up", async () => {
  const now = new Date();
  const d = await dashboard(c.db, other.id, now);
  expect(d.visits.every((v) => indiaDay(v.start) === d.today && v.status !== "cancelled")).toBe(true);
  expect(d.week[0]!.n).toBe(d.visits.length);
  expect(d.fresh).toHaveLength(4);
  for (const days of [7, 30, 90]) {
    const r = await insights(c.db, other, days, now);
    const rows = (await c.db.select({ b: booking, start: slot.start }).from(booking).innerJoin(slot, eq(slot.id, booking.slotId)).where(eq(booking.siteId, other.id))).filter((x) => indiaDay(x.start) >= r.from && indiaDay(x.start) <= r.to);
    const kept = rows.filter((x) => x.b.status !== "cancelled");
    expect(r.bookings).toBe(kept.length);
    expect(r.cancelled).toBe(rows.length - kept.length);
    expect(r.value).toBe(kept.reduce((n, x) => n + x.b.total, 0));
    expect(r.columns.reduce((n, x) => n + x.n, 0)).toBe(kept.length);
    expect(r.areas.reduce((n, x) => n + x.n, 0)).toBe(r.home);
    expect(r.hours.reduce((n, x) => n + x.n, 0)).toBe(kept.length);
  }
  expect(DEMO_BOOKINGS).toBeGreaterThan(60);
});

it("staff logins: add, change password, remove, and stay inside one lab", async () => {
  expect(await addStaff(c.db, brand.id, "new@lab.example", "a-long-password")).toBe(true);
  expect(await addStaff(c.db, brand.id, "new@lab.example", "a-long-password")).toBe(false);
  const token = (await login(c.db, brand.id, "new@lab.example", "a-long-password"))!;
  const second = (await login(c.db, brand.id, "new@lab.example", "a-long-password"))!;
  const me = (await adminFromToken(c.db, brand.id, token))!;
  expect(await changePassword(c.db, me, "wrong", "another-password", token)).toBe(false);
  expect(await changePassword(c.db, me, "a-long-password", "another-password", token)).toBe(true);
  expect(await adminFromToken(c.db, brand.id, token)).not.toBeNull();
  expect(await adminFromToken(c.db, brand.id, second)).toBeNull();
  expect(await login(c.db, brand.id, "new@lab.example", "a-long-password")).toBeNull();
  expect(await removeStaff(c.db, stranger, me.id)).toBe(false);
  expect(await removeStaff(c.db, me, me.id)).toBe(false);
  expect(await removeStaff(c.db, staff, me.id)).toBe(true);
  expect(await adminFromToken(c.db, brand.id, token)).toBeNull();
  expect(JSON.stringify(await listStaff(c.db, brand.id))).not.toMatch(/scrypt|new@lab/);
});
