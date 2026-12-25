import { and, asc, eq, gt, inArray, lt, ne } from "drizzle-orm";
import { addDays, indiaDay, indiaTime } from "@990labs/core/lib/time";
import type { SiteConfig } from "../../sites/types.ts";
import type { TreatmentId } from "../../sites/treatments.ts";
import type { Db } from "../db/client.ts";
import { appointment, leave, practitioner, schedule } from "../db/schema.ts";
import { fits, gridFor, type Span, type WorkRow } from "../lib/diary.ts";
import { ANY } from "../lib/request-schema.ts";

export interface Diary { id: string; name: string; week: WorkRow[]; busy: Span[]; leave: Span[]; visits: Span[] }
/** `dentists` are the ones free at this time. */
export interface TimeView { start: string; end: string; dentists: string[] }
/** `work` is false when no chosen dentist works that day, for example on a Sunday or during leave. */
export interface DayView { day: string; work: boolean; times: TimeView[] }

/** The working hours, leave and appointments of every dentist who does this treatment. */
export async function readDiaries(db: Db, site: SiteConfig, who: { treatment: TreatmentId; dentist?: string }, from: Date, to: Date, ignore?: string): Promise<Diary[]> {
  const people = (await db.select().from(practitioner).where(and(eq(practitioner.siteId, site.id), eq(practitioner.active, true))).orderBy(asc(practitioner.id)))
    .filter((p) => p.treatmentIds.includes(who.treatment) && (!who.dentist || who.dentist === ANY || p.id === who.dentist));
  if (!people.length) return [];
  const ids = people.map((p) => p.id);
  // One after another, because a transaction runs one query at a time.
  const weeks = await db.select().from(schedule).where(and(eq(schedule.siteId, site.id), inArray(schedule.practitionerId, ids)));
  const away = await db.select().from(leave).where(and(eq(leave.siteId, site.id), inArray(leave.practitionerId, ids), lt(leave.start, to), gt(leave.end, from)));
  const booked = await db.select({ id: appointment.id, who: appointment.practitionerId, start: appointment.start, end: appointment.end }).from(appointment)
      .where(and(eq(appointment.siteId, site.id), inArray(appointment.practitionerId, ids), ne(appointment.status, "cancelled"), lt(appointment.start, to), gt(appointment.end, from), ignore ? ne(appointment.id, ignore) : undefined));
  return people.map((p) => {
    const mineAway = away.filter((l) => l.practitionerId === p.id);
    const visits = booked.filter((b) => b.who === p.id);
    return { id: p.id, name: p.name, week: weeks.filter((w) => w.practitionerId === p.id), leave: mineAway, visits, busy: [...mineAway, ...visits] };
  });
}

/** Patients must ask some time before. Staff may add someone who has just walked in. */
export const earliest = (site: SiteConfig, staff: boolean, now: Date) => new Date(now.getTime() + (staff ? -15 : site.leadMinutes) * 60_000);

/** Free times for a treatment. Breaks, leave and taken times are left out completely. */
export async function freeTimes(db: Db, site: SiteConfig, treatment: TreatmentId, dentist: string, { now = new Date(), staff = false, ignore }: { now?: Date; staff?: boolean; ignore?: string } = {}): Promise<DayView[]> {
  const first = indiaDay(now);
  const days = Array.from({ length: site.daysShown }, (_, i) => addDays(first, i));
  const minutes = site.treatments[treatment].minutes;
  const diaries = await readDiaries(db, site, { treatment, dentist }, indiaTime(first, "00:00"), indiaTime(addDays(first, site.daysShown), "00:00"), ignore);
  const soonest = earliest(site, staff, now);
  return days.map((day) => {
    const times = new Map<string, TimeView>();
    let work = false;
    for (const d of diaries) {
      for (const start of gridFor(d.week, day, site.slotStep, minutes)) {
        const span = { start, end: new Date(start.getTime() + minutes * 60_000) };
        if (!fits(d.week, d.leave, day, span)) continue;
        work = true;
        if (start < soonest || !fits(d.week, d.visits, day, span)) continue;
        const key = start.toISOString();
        const t = times.get(key);
        if (t) t.dentists.push(d.id); else times.set(key, { start: key, end: span.end.toISOString(), dentists: [d.id] });
      }
    }
    return { day, work, times: [...times.values()].sort((a, b) => a.start.localeCompare(b.start)) };
  });
}
