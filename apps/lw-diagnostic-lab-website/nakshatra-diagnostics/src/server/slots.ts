import { and, eq, gte, lt, ne, sql } from "drizzle-orm";
import type { SiteConfig } from "../../sites/types.ts";
import type { Db } from "../db/client.ts";
import { booking, slot, type Mode } from "../db/schema.ts";
import { addDays, indiaDay, indiaTime, weekday } from "@990labs/core/lib/time";

export const DAYS_SHOWN = 7;
export const slotId = (siteId: string, mode: Mode, start: Date) => `${siteId}.${mode}.${start.toISOString().slice(0, 16)}`;

/** Slot rows for one day, taken from the config. */
export function slotsForDay(site: SiteConfig, mode: Mode, day: string) {
  const rule = site.slots[mode];
  if (!rule.days.includes(weekday(day))) return [];
  const hours = site.hours[weekday(day) as 0];
  if (mode === "lab" && !hours) return [];
  // Lab visits must finish within that day's opening hours.
  const starts = mode === "home" ? rule.starts : rule.starts.filter((s) => {
    const start = indiaTime(day, s).getTime();
    return start >= indiaTime(day, hours!.open).getTime() && start + rule.minutes * 60_000 <= indiaTime(day, hours!.close).getTime();
  });
  return starts.map((s) => {
    const start = indiaTime(day, s);
    return { id: slotId(site.id, mode, start), siteId: site.id, mode, start, end: new Date(start.getTime() + rule.minutes * 60_000), capacity: rule.capacity };
  });
}

export interface SlotView { id: string; start: string; end: string; state: "open" | "full" | "closed" }
export interface DayView { day: string; slots: SlotView[] }

/** Staff may book a walk-in patient until the time ends. Patients must book earlier. */
export const stillBookable = (site: SiteConfig, s: { start: Date; end: Date }, staff: boolean, now: Date) =>
  staff ? s.end.getTime() > now.getTime() : s.start.getTime() > now.getTime() + site.bookingLeadMinutes * 60_000;

export async function getAvailability(db: Db, site: SiteConfig, mode: Mode, now = new Date(), staff = false): Promise<DayView[]> {
  const today = indiaDay(now);
  const days = Array.from({ length: DAYS_SHOWN }, (_, i) => addDays(today, i));
  const rows = days.flatMap((d) => slotsForDay(site, mode, d));
  if (rows.length) await db.insert(slot).values(rows).onConflictDoNothing();

  const used = await db
    .select({ slotId: booking.slotId, n: sql<number>`count(*)::int` })
    .from(booking)
    .innerJoin(slot, eq(slot.id, booking.slotId))
    .where(and(eq(booking.siteId, site.id), eq(slot.mode, mode), gte(slot.start, indiaTime(today, "00:00")), lt(slot.start, indiaTime(addDays(today, DAYS_SHOWN), "00:00")), ne(booking.status, "cancelled")))
    .groupBy(booking.slotId);
  const count = new Map(used.map((u) => [u.slotId, u.n]));
  const shut = new Set((await db.select({ id: slot.id }).from(slot).where(and(eq(slot.siteId, site.id), eq(slot.closed, true), gte(slot.start, indiaTime(today, "00:00"))))).map((s) => s.id));

  return days.map((day) => ({
    day,
    slots: rows
      .filter((r) => indiaDay(r.start) === day)
      .map((r) => ({
        id: r.id, start: r.start.toISOString(), end: r.end.toISOString(),
        state: shut.has(r.id) || !stillBookable(site, r, staff, now) ? "closed" : (count.get(r.id) ?? 0) >= r.capacity ? "full" : "open",
      })),
  }));
}
