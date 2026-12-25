import { and, eq, ne } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { startPostgres } from "@990labs/core/testing/postgres";
import { brand } from "../../sites/index.ts";
import { connect, type Connection } from "../../src/db/client.ts";
import { adminUser, appointment } from "../../src/db/schema.ts";
import { syncClinic } from "../../src/db/sync.ts";
import { overlaps } from "../../src/lib/diary.ts";
import { createAppointment, moveAppointment } from "../../src/server/appointments.ts";
import { A, B, NOW, THU, TUE, ask, at } from "../helpers.ts";

/** PGlite has one connection, so real races are tested on real PostgreSQL. */
let pg: Awaited<ReturnType<typeof startPostgres>>;
let c: Connection;
beforeAll(async () => {
  pg = await startPostgres();
  c = await connect(pg.url);
  await syncClinic(c.db);
  await c.db.insert(adminUser).values({ id: "a1", siteId: brand.id, email: "a@clinic.example", passwordHash: "x" });
}, 90_000);
afterAll(async () => { await c?.close(); await pg?.stop(); }, 60_000);
beforeEach(() => c.db.delete(appointment));

const noOverlap = async () => {
  const all = await c.db.select().from(appointment).where(and(eq(appointment.siteId, brand.id), ne(appointment.status, "cancelled")));
  for (const a of all) expect(all.some((b) => b !== a && b.practitionerId === a.practitionerId && overlaps(a, b))).toBe(false);
  return all;
};

it("ten people racing for overlapping times with one dentist get no overlap", async () => {
  for (let round = 0; round < 5; round++) {
    await c.db.delete(appointment);
    // Different start times that share minutes: 60-minute visits at 11:00, 11:30 and 12:00.
    const results = await Promise.all(Array.from({ length: 10 }, (_, i) => createAppointment(c.db, brand, ask({ treatment: "root-canal", start: at(TUE, ["11:00", "11:30", "12:00"][i % 3]!) }), NOW)));
    const saved = await noOverlap();
    expect(saved.length).toBe(results.filter((r) => r.ok).length);
    expect(saved.length).toBeGreaterThanOrEqual(1);
    expect(results.filter((r) => !r.ok).every((r) => !r.ok && r.problem === "taken")).toBe(true);
  }
});

it("any available and a named dentist racing for one time never overlap", async () => {
  const results = await Promise.all(Array.from({ length: 12 }, (_, i) => createAppointment(c.db, brand, ask({ dentist: ["any", A.id, B.id][i % 3]!, start: at(THU, "15:00") }), NOW)));
  expect(results.filter((r) => r.ok)).toHaveLength(2); // Two dentists, one each.
  await noOverlap();
});

it("ten identical requests at once save one", async () => {
  const req = ask();
  const results = await Promise.all(Array.from({ length: 10 }, () => createAppointment(c.db, brand, req, NOW)));
  expect(results.every((r) => r.ok)).toBe(true);
  expect(await noOverlap()).toHaveLength(1);
});

it("the same key sent for two dentists saves only one", async () => {
  const req = ask({ start: at(THU, "12:00") });
  const results = await Promise.all([createAppointment(c.db, brand, req, NOW), createAppointment(c.db, brand, { ...req, dentist: B.id }, NOW)]);
  expect(results.filter((r) => r.ok)).toHaveLength(1);
  expect(results.find((r) => !r.ok)).toMatchObject({ problem: "already_saved" });
});

it("staff moving two appointments into one time, while a patient asks for it, cannot overlap", async () => {
  const ids: string[] = [];
  for (const t of ["10:00", "10:30"]) {
    const r = await createAppointment(c.db, brand, ask({ start: at(TUE, t) }), NOW);
    if (r.ok) ids.push((await c.db.select().from(appointment).where(eq(appointment.publicId, r.publicId)))[0]!.id);
  }
  const to = { dentist: A.id, start: at(TUE, "15:00") };
  const results = await Promise.all([...ids.map((id) => moveAppointment(c.db, brand, "a1", id, to, NOW)), createAppointment(c.db, brand, ask({ start: to.start }), NOW)]);
  expect(results.filter((r) => r.ok)).toHaveLength(1);
  await noOverlap();
});
