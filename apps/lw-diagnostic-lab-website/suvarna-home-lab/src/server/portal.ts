import { and, asc, count, desc, eq, gte, inArray, lt, ne, sql } from "drizzle-orm";
import { z } from "zod";
import type { SiteConfig } from "../../sites/types.ts";
import type { Db } from "../db/client.ts";
import { adminSession, adminUser, booking, bookingItem, slot, statusEvent, type Mode } from "../db/schema.ts";
import { checkPassword, hashPassword, sha256 } from "../lib/secrets.ts";
import { addDays, formatDay, formatRange, indiaDay, indiaTime } from "../lib/time.ts";
import type { Admin } from "./admin.ts";
import { slotsForDay, stillBookable } from "./slots.ts";

const itemNames = sql<string>`(select string_agg(${bookingItem.name}, ', ' order by ${bookingItem.name}) from ${bookingItem} where ${bookingItem.bookingId} = ${booking.id})`;
const visitFields = {
  id: booking.id, publicId: booking.publicId, name: booking.patientName, age: booking.patientAge, mobile: booking.patientMobile, mode: booking.mode,
  address: booking.address, pin: booking.pin, status: booking.status, total: booking.total, note: booking.internalNote,
  slotId: booking.slotId, start: slot.start, end: slot.end, items: itemNames,
};
const visits = (db: Db) => db.select(visitFields).from(booking).innerJoin(slot, eq(slot.id, booking.slotId));
export type Visit = Awaited<ReturnType<typeof visits>>[number];

const during = (from: string, to: string) => [gte(slot.start, indiaTime(from, "00:00")), lt(slot.start, indiaTime(addDays(to, 1), "00:00"))];
export const isDay = (v: unknown): v is string => z.iso.date().safeParse(v).success;

/** Everything on the first admin page. */
export async function dashboard(db: Db, siteId: string, now = new Date()) {
  const today = indiaDay(now);
  const last = addDays(today, 6);
  const mine = eq(booking.siteId, siteId);
  const [todays, fresh, [waiting], week] = await Promise.all([
    visits(db).where(and(mine, ...during(today, today), ne(booking.status, "cancelled"))).orderBy(asc(slot.start), asc(booking.id)),
    visits(db).where(and(mine, eq(booking.status, "new"))).orderBy(asc(slot.start), asc(booking.id)),
    db.select({ n: count() }).from(booking).where(and(mine, eq(booking.status, "collected"))),
    db.select({ start: slot.start }).from(booking).innerJoin(slot, eq(slot.id, booking.slotId)).where(and(mine, ...during(today, last), ne(booking.status, "cancelled"))),
  ]);
  const perDay = new Map<string, number>();
  for (const w of week) perDay.set(indiaDay(w.start), (perDay.get(indiaDay(w.start)) ?? 0) + 1);
  return {
    today, visits: todays, fresh, waiting: waiting?.n ?? 0,
    home: todays.filter((v) => v.mode === "home").length,
    toCollect: todays.filter((v) => v.status === "new" || v.status === "confirmed").reduce((n, v) => n + v.total, 0),
    week: Array.from({ length: 7 }, (_, i) => addDays(today, i)).map((day) => ({ day, n: perDay.get(day) ?? 0 })),
  };
}

/** Every time on one day, with who is booked. Times removed from the settings still show if someone is booked. */
export async function daySchedule(db: Db, site: SiteConfig, day: string, now = new Date()) {
  const [saved, booked] = await Promise.all([
    db.select().from(slot).where(and(eq(slot.siteId, site.id), ...during(day, day))),
    visits(db).where(and(eq(booking.siteId, site.id), ...during(day, day), ne(booking.status, "cancelled"))).orderBy(asc(slot.start), asc(booking.createdAt)),
  ]);
  const savedById = new Map(saved.map((s) => [s.id, s]));
  const offered = (["home", "lab"] as Mode[]).flatMap((m) => slotsForDay(site, m, day));
  const old = saved.filter((s) => !offered.some((o) => o.id === s.id) && booked.some((b) => b.slotId === s.id));
  const all = [...offered, ...old].sort((a, b) => a.start.getTime() - b.start.getTime()).map((s) => ({
    id: s.id, mode: s.mode, start: s.start, end: s.end, capacity: savedById.get(s.id)?.capacity ?? s.capacity,
    closed: savedById.get(s.id)?.closed ?? false, over: !stillBookable(site, s, true, now), visits: booked.filter((b) => b.slotId === s.id),
  }));
  return { home: all.filter((s) => s.mode === "home"), lab: all.filter((s) => s.mode === "lab") };
}
export type DaySlot = Awaited<ReturnType<typeof daySchedule>>["home"][number];

/** Stops or restarts new bookings for one time. People already booked keep their place. */
export async function setClosed(db: Db, site: SiteConfig, day: string, id: string, closed: boolean, now = new Date()): Promise<boolean> {
  const row = (["home", "lab"] as Mode[]).flatMap((m) => slotsForDay(site, m, day)).find((s) => s.id === id);
  if (!row || !stillBookable(site, row, true, now) || day > addDays(indiaDay(now), 90)) return false;
  await db.insert(slot).values(row).onConflictDoNothing();
  await db.update(slot).set({ closed }).where(and(eq(slot.id, id), eq(slot.siteId, site.id)));
  return true;
}

export type MoveResult = "ok" | "missing" | "not_allowed" | "closed" | "full";

/** Moves a booking to another time of the same kind. The new time is locked, so it cannot be overbooked. */
export async function moveBooking(db: Db, site: SiteConfig, admin: Admin, id: string, to: string, now = new Date()): Promise<MoveResult> {
  if (!z.uuid().safeParse(id).success) return "missing";
  return db.transaction(async (tx) => {
    const mine = and(eq(booking.id, id), eq(booking.siteId, admin.siteId));
    const [b] = await tx.select().from(booking).where(mine).for("update");
    if (!b) return "missing";
    if (b.status !== "new" && b.status !== "confirmed") return "not_allowed";
    if (b.slotId === to) return "ok";
    const [next] = await tx.select().from(slot).where(and(eq(slot.id, to), eq(slot.siteId, admin.siteId), eq(slot.mode, b.mode))).for("update");
    if (!next || next.closed || !stillBookable(site, next, true, now)) return "closed";
    const [used] = await tx.select({ n: count() }).from(booking).where(and(eq(booking.slotId, to), ne(booking.status, "cancelled")));
    if ((used?.n ?? 0) >= next.capacity) return "full";
    await tx.update(booking).set({ slotId: to }).where(mine);
    await tx.insert(statusEvent).values({ bookingId: id, oldStatus: b.status, newStatus: b.status, adminId: admin.id, createdAt: now, note: `Moved to ${formatDay(next.start)}, ${formatRange(next.start, next.end)}` });
    return "ok";
  });
}

/** A patient is one name with one mobile number, because families often share a phone. */
export async function listPatients(db: Db, siteId: string, q = "", limit = 50) {
  const rows = await visits(db).where(eq(booking.siteId, siteId)).orderBy(desc(slot.start), desc(booking.id));
  const people = new Map<string, { id: string; name: string; age: number; mobile: string; bookings: number; last: Date; value: number }>();
  for (const r of rows) {
    const key = personKey(r);
    const p = people.get(key);
    const value = r.status === "cancelled" ? 0 : r.total;
    if (p) { p.bookings++; p.value += value; } else people.set(key, { id: r.id, name: r.name, age: r.age, mobile: r.mobile, bookings: 1, last: r.start, value });
  }
  const text = q.trim().toLowerCase();
  const digits = text.replace(/[\s-]/g, "").replace(/^\+91/, "");
  const found = [...people.values()].filter((p) => !text || p.name.toLowerCase().includes(text) || (/^\d{3,}$/.test(digits) && p.mobile.includes(digits)));
  return { matches: found.length, returning: found.filter((p) => p.bookings > 1).length, rows: found.slice(0, limit).map((p) => ({ ...p, last: p.last.toISOString() })) };
}
export type PatientList = Awaited<ReturnType<typeof listPatients>>;
const personKey = (p: { name: string; mobile: string }) => `${p.mobile}\n${p.name.trim().toLowerCase()}`;

/** Opened by a booking's id, so no name or phone number appears in the web address. */
export async function patientDetail(db: Db, siteId: string, bookingId: string) {
  if (!z.uuid().safeParse(bookingId).success) return null;
  const [one] = await visits(db).where(and(eq(booking.siteId, siteId), eq(booking.id, bookingId)));
  if (!one) return null;
  const same = await visits(db).where(and(eq(booking.siteId, siteId), eq(booking.patientMobile, one.mobile))).orderBy(desc(slot.start), desc(booking.id));
  const mine = same.filter((v) => personKey(v) === personKey(one));
  const others = new Map(same.filter((v) => personKey(v) !== personKey(one)).map((v) => [personKey(v), { id: v.id, name: v.name }]));
  return { name: one.name, age: mine[0]!.age, mobile: one.mobile, visits: mine, family: [...others.values()], address: mine.find((v) => v.address) ?? null };
}

/** Counts for the last `days` days by visit date. Cancelled bookings count only as cancelled. */
export async function insights(db: Db, site: SiteConfig, days: number, now = new Date()) {
  const to = indiaDay(now);
  const from = addDays(to, 1 - days);
  const all = await db.select({ id: booking.id, mode: booking.mode, pin: booking.pin, status: booking.status, total: booking.total, start: slot.start })
    .from(booking).innerJoin(slot, eq(slot.id, booking.slotId)).where(and(eq(booking.siteId, site.id), ...during(from, to)));
  const kept = all.filter((b) => b.status !== "cancelled");
  const items = kept.length ? await db.select({ name: bookingItem.name, n: count() }).from(bookingItem).where(inArray(bookingItem.bookingId, kept.map((b) => b.id))).groupBy(bookingItem.name).orderBy(desc(count()), asc(bookingItem.name)) : [];
  // 90 days are shown as weeks, so every column stays wide enough to read and touch.
  const step = days > 31 ? 7 : 1;
  const columns = Array.from({ length: Math.ceil(days / step) }, (_, i) => {
    const end = addDays(to, -step * (Math.ceil(days / step) - 1 - i));
    const start = addDays(end, 1 - step);
    return { start: start < from ? from : start, end, n: kept.filter((b) => { const d = indiaDay(b.start); return d >= start && d <= end; }).length };
  });
  const tally = (keys: string[]) => { const m = new Map<string, number>(); for (const k of keys) m.set(k, (m.get(k) ?? 0) + 1); return m; };
  const pins = tally(kept.filter((b) => b.mode === "home").map((b) => b.pin!));
  const starts = tally(kept.map((b) => new Date(b.start.getTime() + 330 * 60_000).toISOString().slice(11, 13)));
  return {
    from, to, columns, bookings: kept.length, cancelled: all.length - kept.length, home: kept.filter((b) => b.mode === "home").length,
    value: kept.reduce((n, b) => n + b.total, 0), top: items.slice(0, 8),
    areas: [...pins].map(([pin, n]) => ({ name: site.areas.find((a) => a.pin === pin)?.name ?? pin, n })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)),
    hours: [...starts].sort(([a], [b]) => a.localeCompare(b)).map(([h, n]) => ({ hour: Number(h), n })),
  };
}

export const passwordField = z.string().min(12, "Use 12 characters or more").max(200, "Use 200 characters or fewer");
export const emailField = z.email("Enter an email address, for example name@lab.in").max(200).transform((v) => v.toLowerCase());

export const listStaff = (db: Db, siteId: string) => db.select({ id: adminUser.id, email: adminUser.email }).from(adminUser).where(eq(adminUser.siteId, siteId)).orderBy(asc(adminUser.email));

export async function addStaff(db: Db, siteId: string, email: string, password: string): Promise<boolean> {
  const made = await db.insert(adminUser).values({ id: crypto.randomUUID(), siteId, email, passwordHash: await hashPassword(password) }).onConflictDoNothing().returning({ id: adminUser.id });
  return made.length === 1;
}

/** Nobody can remove themselves, so a lab always keeps at least one login. The person is logged out at once. */
export async function removeStaff(db: Db, admin: Admin, id: string): Promise<boolean> {
  if (id === admin.id) return false;
  return db.transaction(async (tx) => {
    // Locked in a fixed order, so two people cannot remove each other at the same moment.
    const all = await tx.select({ id: adminUser.id }).from(adminUser).where(eq(adminUser.siteId, admin.siteId)).orderBy(asc(adminUser.id)).for("update");
    if (!all.some((a) => a.id === admin.id) || !all.some((a) => a.id === id)) return false;
    await tx.delete(adminUser).where(and(eq(adminUser.id, id), eq(adminUser.siteId, admin.siteId)));
    return true;
  });
}

/** Changing a password logs out every other device that used the old one. */
export async function changePassword(db: Db, admin: Admin, current: string, next: string, token: string): Promise<boolean> {
  const mine = and(eq(adminUser.id, admin.id), eq(adminUser.siteId, admin.siteId));
  const [me] = await db.select().from(adminUser).where(mine);
  if (!me || !(await checkPassword(current, me.passwordHash))) return false;
  const passwordHash = await hashPassword(next);
  await db.transaction(async (tx) => {
    await tx.update(adminUser).set({ passwordHash }).where(mine);
    await tx.delete(adminSession).where(and(eq(adminSession.adminId, admin.id), ne(adminSession.tokenHash, sha256(token))));
  });
  return true;
}

