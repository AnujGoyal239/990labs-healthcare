import { indiaTime, weekday } from "@990labs/core/lib/time";

/* The rules for free times. Nothing here touches the database, so every rule is easy to test. */

export interface Span { start: Date; end: Date }
export interface WorkRow { weekday: number; start: string; end: string; breaks: { start: string; end: string }[] }

export const overlaps = (a: Span, b: Span) => a.start < b.end && b.start < a.end;

/** Why a dentist cannot take a time, or null when they can. `busy` holds appointments and leave. */
export function fits(week: WorkRow[], busy: Span[], day: string, want: Span): boolean {
  const work = week.find((w) => w.weekday === weekday(day));
  if (!work) return false;
  if (want.start < indiaTime(day, work.start) || want.end > indiaTime(day, work.end)) return false;
  if (work.breaks.some((b) => overlaps(want, { start: indiaTime(day, b.start), end: indiaTime(day, b.end) }))) return false;
  return !busy.some((b) => overlaps(want, b));
}

/** Every start time in a working day, counted from midnight so that all dentists share the same grid. */
export function gridFor(week: WorkRow[], day: string, step: number, minutes: number): Date[] {
  const work = week.find((w) => w.weekday === weekday(day));
  if (!work) return [];
  const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const midnight = indiaTime(day, "00:00").getTime();
  const out: Date[] = [];
  for (let m = Math.ceil(toMinutes(work.start) / step) * step; m + minutes <= toMinutes(work.end); m += step) out.push(new Date(midnight + m * 60_000));
  return out;
}
