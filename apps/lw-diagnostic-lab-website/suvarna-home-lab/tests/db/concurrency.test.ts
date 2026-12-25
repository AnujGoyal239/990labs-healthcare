import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import EmbeddedPostgres from "embedded-postgres";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import { brand } from "../../sites/index.ts";
import { connect, type Connection } from "../../src/db/client.ts";
import { adminUser, booking, slot } from "../../src/db/schema.ts";
import { syncCatalogue } from "../../src/db/sync.ts";
import { createBooking } from "../../src/server/bookings.ts";
import { moveBooking } from "../../src/server/portal.ts";
import { homeRequest, openSlot } from "../helpers.ts";

/** PGlite has one connection, so real races are tested on real PostgreSQL. */
let pg: EmbeddedPostgres;
let c: Connection;
let dir: string;

const freePort = () => new Promise<number>((ok) => {
  const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address() as net.AddressInfo; s.close(() => ok(port)); });
});

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "lw-pg-"));
  const port = await freePort();
  pg = new EmbeddedPostgres({ databaseDir: path.join(dir, "data"), user: "postgres", password: "test", port, persistent: false, initdbFlags: ["--encoding=UTF8", "--locale=C"], onLog: () => {}, onError: () => {} });
  await pg.initialise();
  await pg.start();
  await pg.createDatabase("lw");
  c = await connect(`postgres://postgres:test@127.0.0.1:${port}/lw`);
  await syncCatalogue(c.db);
}, 90_000);
afterAll(async () => { await c?.close(); await pg?.stop(); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }, 60_000);

it("ten people racing for the last place produce one booking", async () => {
  for (let round = 0; round < 5; round++) {
    const id = await openSlot(c.db, "home", brand, round);
    await c.db.update(slot).set({ capacity: 1 }).where(eq(slot.id, id));
    const results = await Promise.all(Array.from({ length: 10 }, () => createBooking(c.db, brand, homeRequest(id))));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok && r.problem === "slot_full")).toHaveLength(9);
    expect(await c.db.select().from(booking).where(eq(booking.slotId, id))).toHaveLength(1);
  }
});

it("ten identical requests at once produce one booking", async () => {
  const req = homeRequest(await openSlot(c.db, "home", brand, 8));
  const results = await Promise.all(Array.from({ length: 10 }, () => createBooking(c.db, brand, req)));
  expect(results.every((r) => r.ok)).toBe(true);
  expect(new Set(results.map((r) => r.ok && r.publicId)).size).toBe(1);
  expect(await c.db.select().from(booking).where(eq(booking.idempotencyKey, req.key))).toHaveLength(1);
});

it("the same key sent for two different times saves only one", async () => {
  const [a, b] = [await openSlot(c.db, "home", brand, 9), await openSlot(c.db, "home", brand, 10)];
  const req = homeRequest(a);
  const results = await Promise.all([createBooking(c.db, brand, req), createBooking(c.db, brand, { ...req, slotId: b })]);
  expect(results.filter((r) => r.ok)).toHaveLength(1);
  expect(results.find((r) => !r.ok)).toMatchObject({ problem: "already_saved" });
});

it("staff moving two bookings into the last place at once cannot overbook it", async () => {
  await c.db.insert(adminUser).values({ id: "a1", siteId: brand.id, email: "a@lab.example", passwordHash: "x" });
  const to = await openSlot(c.db, "home", brand, 14);
  await c.db.update(slot).set({ capacity: 1 }).where(eq(slot.id, to));
  const ids: string[] = [];
  for (const n of [11, 12, 13]) {
    const r = await createBooking(c.db, brand, homeRequest(await openSlot(c.db, "home", brand, n)));
    if (r.ok) ids.push((await c.db.select().from(booking).where(eq(booking.publicId, r.publicId)))[0]!.id);
  }
  const results = await Promise.all([...ids.map((id) => moveBooking(c.db, brand, { id: "a1", siteId: brand.id, email: "a@lab.example" }, id, to)), createBooking(c.db, brand, homeRequest(to)).then((r) => (r.ok ? "ok" : "full"))]);
  expect(results.filter((r) => r === "ok")).toHaveLength(1);
  expect(await c.db.select().from(booking).where(eq(booking.slotId, to))).toHaveLength(1);
});
