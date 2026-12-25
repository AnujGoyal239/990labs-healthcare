import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { login, adminFromToken } from "@990labs/core/server/auth";
import { indiaDay } from "@990labs/core/lib/time";
import { brand } from "../../sites/index.ts";
import { connect, type Connection } from "../../src/db/client.ts";
import { adminUser, appointment, appointmentEvent, leave, practitioner, schedule } from "../../src/db/schema.ts";
import { DEMO_PASSWORD, PRD_APPOINTMENTS, demoEmail, demoLeaveDay, seed } from "../../src/db/seed.ts";
import { syncClinic } from "../../src/db/sync.ts";
import { fits, overlaps } from "../../src/lib/diary.ts";
import { appointmentDetail, changeStatus, dashboard, dayDiary, insights, listAppointments, listPatients, noFilter, patientDetail, saveNote } from "../../src/server/admin.ts";
import { byToken, createAppointment, moveAppointment } from "../../src/server/appointments.ts";
import { freeTimes } from "../../src/server/availability.ts";
import { A, B, MON, NOW, SUN, THU, TUE, WED, ask, at, other } from "../helpers.ts";

let c: Connection;
const staff = { id: "a1", siteId: brand.id, email: "a@clinic.example" };
beforeAll(async () => {
  c = await connect();
  await syncClinic(c.db, [brand, other]);
  await c.db.insert(adminUser).values([{ ...staff, passwordHash: "x" }, { id: "b1", siteId: other.id, email: "b@clinic.example", passwordHash: "x" }]);
});
afterAll(() => c.close());
beforeEach(async () => { await c.db.delete(appointment); await c.db.delete(leave); });

const save = async (extra: Parameters<typeof ask>[0] = {}, site = brand) => {
  const r = await createAppointment(c.db, site, ask(extra), NOW);
  if (!r.ok) throw new Error(r.message);
  const [row] = await c.db.select().from(appointment).where(eq(appointment.publicId, r.publicId));
  return { ...r, row: row! };
};
const times = async (day: string, dentist = A.id, opts = {}) => (await freeTimes(c.db, brand, "cleaning", dentist, { now: NOW, ...opts })).find((d) => d.day === day)!;
const starts = async (day: string, dentist?: string, opts?: object) => (await times(day, dentist, opts)).times.map((t) => t.start);

describe("free times", () => {
  it("leaves out breaks, days off, past times and leave", async () => {
    const tue = await starts(TUE);
    expect(tue).toContain(at(TUE, "13:00"));
    expect(tue).not.toContain(at(TUE, "13:30"));
    expect(tue).not.toContain(at(TUE, "14:00"));
    expect(tue).toContain(at(TUE, "14:30"));
    expect(await times(SUN)).toMatchObject({ work: false, times: [] });
    expect((await starts(MON))[0]).toBe(at(MON, "11:00")); // Two hours' notice from 9 am.
    await c.db.insert(leave).values({ id: "l", siteId: brand.id, practitionerId: A.id, start: new Date(at(WED, "12:00")), end: new Date(at(WED, "16:00")) });
    const wed = await starts(WED);
    expect(wed).toContain(at(WED, "11:30"));
    for (const t of ["12:00", "13:00", "15:30"]) expect(wed).not.toContain(at(WED, t));
    expect(wed).toContain(at(WED, "16:00"));
    expect(await createAppointment(c.db, brand, ask({ start: at(WED, "15:00") }), NOW)).toMatchObject({ ok: false, problem: "closed" });
  });
  it("treatment length matters: a 60-minute visit cannot start before a break or an appointment", async () => {
    await save({ start: at(TUE, "11:00") });
    const long = (await freeTimes(c.db, brand, "root-canal", A.id, { now: NOW })).find((d) => d.day === TUE)!.times.map((t) => t.start);
    for (const t of ["10:30", "11:00", "13:00"]) expect(long).not.toContain(at(TUE, t));
    for (const t of ["10:00", "11:30", "12:30"]) expect(long).toContain(at(TUE, t));
  });
  it("only offers dentists who do the treatment", async () => {
    const days = await freeTimes(c.db, brand, "implant", "any", { now: NOW });
    expect(new Set(days.flatMap((d) => d.times.flatMap((t) => t.dentists)))).toEqual(new Set([B.id]));
    expect(await createAppointment(c.db, brand, ask({ treatment: "implant", dentist: A.id }), NOW)).toMatchObject({ ok: false, problem: "dentist" });
  });
});

describe("requests", () => {
  it("a pending request holds its time, and cancelling gives it back", async () => {
    const { row } = await save();
    expect(row.status).toBe("requested");
    expect(await starts(TUE)).not.toContain(at(TUE, "11:00"));
    expect(await createAppointment(c.db, brand, ask(), NOW)).toMatchObject({ ok: false, problem: "taken" });
    expect(await changeStatus(c.db, staff, row.id, "requested", "cancelled", NOW)).toBe("ok");
    expect(await starts(TUE)).toContain(at(TUE, "11:00"));
  });
  it("any available gives a free dentist at the moment of saving", async () => {
    const both = at(TUE, "16:00"); // Dentist B is off on Tuesdays.
    expect((await save({ dentist: "any", start: both })).row.practitionerId).toBe(A.id);
    const thu = at(THU, "12:00");
    const first = await save({ dentist: "any", start: thu });
    const second = await save({ dentist: "any", start: thu });
    expect(new Set([first.row.practitionerId, second.row.practitionerId])).toEqual(new Set([A.id, B.id]));
    expect(first.row.anyDentist).toBe(true);
    expect(await createAppointment(c.db, brand, ask({ dentist: "any", start: thu }), NOW)).toMatchObject({ ok: false, problem: "taken" });
  });
  it("the same request twice is saved once, and changed details are refused", async () => {
    const req = ask();
    const a = await createAppointment(c.db, brand, req, NOW);
    const b = await createAppointment(c.db, brand, req, NOW);
    expect(a.ok && b.ok && a.token === b.token && b.repeated).toBe(true);
    expect(await createAppointment(c.db, brand, { ...req, name: "Someone Else" }, NOW)).toMatchObject({ ok: false, problem: "already_saved" });
    expect(await c.db.select().from(appointment)).toHaveLength(1);
  });
  it("refuses times off the grid, in the past or too far ahead", async () => {
    for (const start of [at(TUE, "11:10"), at(MON, "10:00"), at("2027-03-01", "11:00"), at("2020-01-06", "11:00")])
      expect(await createAppointment(c.db, brand, ask({ start }), NOW), start).toMatchObject({ ok: false, problem: "closed" });
  });
  it("keeps the guardian only for a child", async () => {
    expect((await save({ age: "under18", guardian: "Test Parent" })).row).toMatchObject({ under18: true, guardianName: "Test Parent" });
    expect((await save({ guardian: "Left over", start: at(TUE, "15:00") })).row.guardianName).toBeNull();
  });
  it("the private link shows no phone number, guardian or note", async () => {
    const { token } = await save({ note: "secret note", age: "under18", guardian: "Hidden Parent" });
    const seen = await byToken(c.db, brand.id, token);
    expect(seen).toMatchObject({ status: "requested", treatment: "Teeth cleaning" });
    expect(JSON.stringify(seen)).not.toMatch(/6000000099|secret|Hidden/);
    expect(await byToken(c.db, brand.id, "wrong")).toBeNull();
    expect(await byToken(c.db, other.id, token)).toBeNull();
  });
});

describe("moving", () => {
  it("holds the new time, releases the old one, keeps the status and records it", async () => {
    const { row, token } = await save();
    await changeStatus(c.db, staff, row.id, "requested", "confirmed", NOW);
    expect(await moveAppointment(c.db, brand, staff.id, row.id, { dentist: B.id, start: at(THU, "17:00") }, NOW)).toEqual({ ok: true });
    expect(await starts(TUE)).toContain(at(TUE, "11:00"));
    expect(await starts(THU, B.id)).not.toContain(at(THU, "17:00"));
    expect(await byToken(c.db, brand.id, token)).toMatchObject({ status: "confirmed", dentist: B.name, start: new Date(at(THU, "17:00")) });
    const d = (await appointmentDetail(c.db, brand.id, row.id))!;
    expect(d.events.at(-1)!.text).toMatch(new RegExp(`^Moved from Tue, 5 Jan, 11 am with ${A.name} to Thu, 7 Jan, 5 pm with ${B.name}$`));
    expect(d.events.at(-1)!.by).toBe(staff.email);
  });
  it("a taken time leaves the old one unchanged", async () => {
    await save({ start: at(TUE, "15:00") });
    const { row } = await save();
    expect(await moveAppointment(c.db, brand, staff.id, row.id, { dentist: A.id, start: at(TUE, "15:00") }, NOW)).toMatchObject({ ok: false, reason: "taken" });
    expect(await moveAppointment(c.db, brand, staff.id, row.id, { dentist: A.id, start: at(TUE, "14:00") }, NOW)).toMatchObject({ ok: false, reason: "closed" });
    const [now] = await c.db.select().from(appointment).where(eq(appointment.id, row.id));
    expect(now!.start).toEqual(row.start);
    expect(await starts(TUE)).not.toContain(at(TUE, "11:00"));
  });
  it("can move by less than its own length, but not after it is closed", async () => {
    const { row } = await save({ treatment: "root-canal", start: at(TUE, "10:00") });
    expect(await moveAppointment(c.db, brand, staff.id, row.id, { dentist: A.id, start: at(TUE, "10:30") }, NOW)).toEqual({ ok: true });
    await changeStatus(c.db, staff, row.id, "requested", "cancelled", NOW);
    expect(await moveAppointment(c.db, brand, staff.id, row.id, { dentist: A.id, start: at(TUE, "15:00") }, NOW)).toMatchObject({ reason: "not_allowed" });
  });
});

describe("staff", () => {
  it("one clinic's staff cannot see or change another's", async () => {
    const { row } = await save();
    const them = { id: "b1", siteId: other.id, email: "b@clinic.example" };
    expect(await appointmentDetail(c.db, other.id, row.id)).toBeNull();
    expect(await patientDetail(c.db, other.id, row.id)).toBeNull();
    expect((await listAppointments(c.db, other.id, noFilter, NOW)).rows).toEqual([]);
    expect((await listPatients(c.db, other.id)).rows).toEqual([]);
    expect((await dashboard(c.db, other.id, NOW)).waiting).toEqual([]);
    expect((await dayDiary(c.db, other.id, TUE)).flatMap((d) => d.visits)).toEqual([]);
    expect(await changeStatus(c.db, them, row.id, "requested", "confirmed", NOW)).toBe("missing");
    expect(await saveNote(c.db, them, row.id, "x")).toBe(false);
    expect(await moveAppointment(c.db, other, them.id, row.id, { dentist: A.id, start: at(THU, "11:00") }, NOW)).toMatchObject({ reason: "missing" });
    // The same time in another clinic is not affected.
    await save({}, other);
  });
  it("cannot overwrite a colleague, skip a step, or finish a visit before it starts", async () => {
    const { row } = await save();
    expect(await changeStatus(c.db, staff, row.id, "requested", "completed", NOW)).toBe("not_allowed");
    expect(await changeStatus(c.db, staff, row.id, "requested", "confirmed", NOW)).toBe("ok");
    expect(await changeStatus(c.db, staff, row.id, "requested", "cancelled", NOW)).toBe("changed");
    expect(await changeStatus(c.db, staff, row.id, "confirmed", "no_show", NOW)).toBe("too_early");
    expect(await changeStatus(c.db, staff, row.id, "confirmed", "no_show", new Date(at(TUE, "11:20")))).toBe("ok");
  });
  it("filters by date, dentist and status, and searches name, phone and ID", async () => {
    const a = await save({ name: "Asha One", mobile: "6111111111" });
    await save({ name: "Percent 100%", dentist: B.id, start: at(THU, "12:00") });
    const find = async (f: object) => (await listAppointments(c.db, brand.id, { ...noFilter, ...f }, NOW)).rows.map((r) => r.name);
    expect(await find({ date: TUE })).toEqual(["Asha One"]);
    expect(await find({ dentist: B.id })).toEqual(["Percent 100%"]);
    expect(await find({ status: "confirmed" })).toEqual([]);
    expect(await find({ q: "asha" })).toEqual(["Asha One"]);
    expect(await find({ q: "+91 61111 11111" })).toEqual(["Asha One"]);
    expect(await find({ q: a.publicId.toLowerCase() })).toEqual(["Asha One"]);
    expect(await find({ q: "%" })).toEqual(["Percent 100%"]);
  });
  it("adds a confirmed appointment and may use a time that has just started", async () => {
    const r = await createAppointment(c.db, brand, ask({ start: at(MON, "10:00") }), new Date(at(MON, "10:05")), staff.id);
    expect(r.ok).toBe(true);
    const [row] = await c.db.select().from(appointment);
    expect(row!.status).toBe("confirmed");
    const [e] = await c.db.select().from(appointmentEvent);
    expect(e).toMatchObject({ adminId: staff.id, eventType: "created" });
  });
});

describe("demo data", () => {
  it("covers every status, never overlaps, and respects breaks and leave", async () => {
    for (const day of ["2027-01-04", "2027-01-08", "2027-01-09", "2027-01-10"]) {
      const now = new Date(`${day}T12:10:00+05:30`);
      await seed(c.db, now, DEMO_PASSWORD, [brand]);
      const all = await c.db.select().from(appointment).where(eq(appointment.siteId, brand.id));
      const first = all.filter((a) => Number(a.publicId.slice(-2)) <= PRD_APPOINTMENTS && a.publicId.length === `${brand.bookingPrefix}-DEMO01`.length);
      expect(first).toHaveLength(PRD_APPOINTMENTS);
      expect(new Set(first.map((a) => a.status))).toEqual(new Set(["requested", "confirmed", "completed", "cancelled", "no_show"]));
      const weeks = await c.db.select().from(schedule).where(eq(schedule.siteId, brand.id));
      const away = await c.db.select().from(leave).where(eq(leave.siteId, brand.id));
      expect(away).toHaveLength(1);
      expect(brand.dentists[0]!.week[new Date(demoLeaveDay(brand, now)!.day + "T00:00:00Z").getUTCDay()]).not.toBeNull();
      const held = all.filter((a) => a.status !== "cancelled");
      for (const a of held) {
        const mine = held.filter((b) => b !== a && b.practitionerId === a.practitionerId);
        expect(mine.some((b) => overlaps(a, b)), a.publicId).toBe(false);
        expect(fits(weeks.filter((w) => w.practitionerId === a.practitionerId), away.filter((l) => l.practitionerId === a.practitionerId), indiaDay(a.start), a), a.publicId).toBe(true);
        expect(a.patientName).toMatch(/^Demo /);
        expect(a.patientMobile).toMatch(/^60000000\d\d$/);
      }
      for (const n of [7, 30, 90]) { const r = await insights(c.db, brand, n, now); expect(r.columns.reduce((x, y) => x + y.n, 0)).toBe(r.total); }
    }
  }, 60_000);
  it("the demo login works only for its own clinic", async () => {
    const token = (await login(c.db, brand.id, demoEmail(brand.id), DEMO_PASSWORD))!;
    expect(await adminFromToken(c.db, brand.id, token)).toMatchObject({ siteId: brand.id });
    expect(await adminFromToken(c.db, other.id, token)).toBeNull();
    expect(await login(c.db, other.id, demoEmail(brand.id), DEMO_PASSWORD)).toBeNull();
  });
  it("settings changes keep old appointments and hide a dentist who left", async () => {
    const fewer = { ...brand, dentists: brand.dentists.slice(0, 1) };
    await syncClinic(c.db, [fewer]);
    const [k] = await c.db.select().from(practitioner).where(and(eq(practitioner.siteId, brand.id), eq(practitioner.id, B.id)));
    expect(k!.active).toBe(false);
    expect((await freeTimes(c.db, fewer, "implant", "any")).every((d) => !d.work)).toBe(true);
    await syncClinic(c.db, [brand]);
  });
});
