import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import { brand } from "../../sites/index.ts";
import { connect, type Connection } from "../../src/db/client.ts";
import { adminSession, booking, statusEvent } from "../../src/db/schema.ts";
import { DEMO_BOOKINGS, DEMO_PASSWORD, demoEmail, seed } from "../../src/db/seed.ts";
import { adminFromToken, login, logout, type Admin } from "@990labs/core/server/auth";
import { bookingDetail, changeStatus, listBookings, noFilter, saveNote } from "../../src/server/admin.ts";
import { createBooking, getBookingByToken } from "../../src/server/bookings.ts";
import { reportDetailsMatch, reportLink, reportLinkValid, sampleReport } from "../../src/server/report.ts";
import { homeRequest, openSlot, other } from "../helpers.ts";

let c: Connection;
let staff: Admin;
let otherAdmin: Admin;
const signIn = async (site: string) => (await adminFromToken(c.db, site, (await login(c.db, site, demoEmail(site), DEMO_PASSWORD))!))!;
beforeAll(async () => { c = await connect(); await seed(c.db, new Date(), DEMO_PASSWORD, [brand, other]); [staff, otherAdmin] = [await signIn(brand.id), await signIn(other.id)]; });
afterAll(() => c.close());

it("login needs the right password, email and lab", async () => {
  expect(await login(c.db, brand.id, demoEmail(brand.id), "wrong")).toBeNull();
  expect(await login(c.db, brand.id, "nobody@lab.example", DEMO_PASSWORD)).toBeNull();
  expect(await login(c.db, brand.id, demoEmail(other.id), DEMO_PASSWORD)).toBeNull();
});

it("a session works only for its own lab, until logout or expiry", async () => {
  const t = (await login(c.db, brand.id, demoEmail(brand.id), DEMO_PASSWORD))!;
  expect(await adminFromToken(c.db, brand.id, t)).toMatchObject({ siteId: brand.id });
  expect(await adminFromToken(c.db, other.id, t)).toBeNull();
  expect(await adminFromToken(c.db, brand.id, "guess")).toBeNull();
  expect(await adminFromToken(c.db, brand.id, undefined)).toBeNull();
  expect(await adminFromToken(c.db, brand.id, t, new Date(Date.now() + 13 * 3_600_000))).toBeNull();
  expect((await c.db.select().from(adminSession)).some((s) => s.tokenHash === t)).toBe(false);
  await logout(c.db, t);
  expect(await adminFromToken(c.db, brand.id, t)).toBeNull();
});

it("one lab cannot list, open, change or annotate another lab's booking", async () => {
  const [b] = (await listBookings(c.db, brand.id, { ...noFilter, status: "new" })).rows;
  expect((await listBookings(c.db, other.id, { ...noFilter, limit: 500 })).rows.some((r) => r.id === b!.id)).toBe(false);
  expect((await listBookings(c.db, other.id, { ...noFilter, q: b!.publicId })).rows).toEqual([]);
  expect(await bookingDetail(c.db, other.id, b!.id)).toBeNull();
  expect(await changeStatus(c.db, otherAdmin, b!.id, "new", "confirmed")).toBe("missing");
  expect(await saveNote(c.db, otherAdmin, b!.id, "x")).toBe(false);
  expect(await bookingDetail(c.db, brand.id, b!.id)).toMatchObject({ status: "new", note: "" });
});

it("filters and searches", async () => {
  const find = async (f: object) => (await listBookings(c.db, brand.id, { ...noFilter, ...f }));
  expect((await find({})).matches).toBe(DEMO_BOOKINGS);
  expect((await find({ status: "cancelled" })).rows.every((r) => r.status === "cancelled")).toBe(true);
  expect((await find({ mode: "lab" })).rows.every((r) => r.mode === "lab")).toBe(true);
  expect((await find({ q: "asha" })).rows.map((r) => r.name)).toEqual(["Demo Asha Kulkarni"]);
  expect((await find({ q: "+91 60000 00003" })).matches).toBe(1);
  expect((await find({ q: `${brand.bookingPrefix.toLowerCase()}-demo04` })).matches).toBe(1);
  expect((await find({ q: "%" })).matches).toBe(0);
  const all = await find({});
  expect((await find({ date: all.today })).matches).toBe(all.summary.today);
  expect(all.summary.new).toBe(4);
  expect((await find({ limit: 5 })).rows).toHaveLength(5);
});

it("a status change follows the flow, is recorded, and reaches the patient's page", async () => {
  const made = await createBooking(c.db, brand, homeRequest(await openSlot(c.db, "home", brand, 12)));
  if (!made.ok) throw new Error();
  const id = (await c.db.select().from(booking).where(eq(booking.publicId, made.publicId)))[0]!.id;
  expect(await changeStatus(c.db, staff, id, "new", "ready")).toBe("not_allowed");
  expect(await changeStatus(c.db, staff, id, "new", "confirmed")).toBe("ok");
  expect(await changeStatus(c.db, staff, id, "new", "cancelled")).toBe("changed");
  expect((await getBookingByToken(c.db, brand.id, made.token))!.status).toBe("confirmed");
  expect(await changeStatus(c.db, staff, id, "confirmed", "collected")).toBe("ok");
  expect(await changeStatus(c.db, staff, id, "collected", "cancelled")).toBe("not_allowed");
  const events = await c.db.select().from(statusEvent).where(eq(statusEvent.bookingId, id));
  expect(events.map((e) => [e.oldStatus, e.newStatus, e.adminId])).toEqual([[null, "new", null], ["new", "confirmed", staff.id], ["confirmed", "collected", staff.id]]);
  expect(await saveNote(c.db, staff, id, "Ring the bell twice")).toBe(true);
  expect((await bookingDetail(c.db, brand.id, id))!.note).toBe("Ring the bell twice");
  expect(JSON.stringify(await getBookingByToken(c.db, brand.id, made.token))).not.toContain("Ring the bell");
});

it("the sample report needs both details and its link expires", async () => {
  const id = `${brand.bookingPrefix}-DEMO10`;
  expect(reportDetailsMatch(brand, ` ${id.toLowerCase()} `, "sample24")).toBe(true);
  expect(reportDetailsMatch(brand, id, "x")).toBe(false);
  expect(reportDetailsMatch(brand, "x", "SAMPLE24")).toBe(false);
  expect(reportDetailsMatch({ ...brand, demo: false }, id, "SAMPLE24")).toBe(false);
  const q = new URL(reportLink(brand.id), "http://x").searchParams;
  const [u, k] = [q.get("until")!, q.get("key")!];
  expect(reportLinkValid(brand.id, u, k)).toBe(true);
  expect(reportLinkValid(other.id, u, k)).toBe(false);
  expect(reportLinkValid(brand.id, String(Number(u) + 1), k)).toBe(false);
  expect(reportLinkValid(brand.id, u, k, Date.now() + 11 * 60_000)).toBe(false);
  expect(Buffer.from(await sampleReport(brand)).subarray(0, 5).toString()).toBe("%PDF-");
});
