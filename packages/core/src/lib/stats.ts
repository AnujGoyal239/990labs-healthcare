import { addDays } from "./time.ts";

export function tally(keys: string[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const k of keys) m.set(k, (m.get(k) ?? 0) + 1);
  return m;
}

/** Counts per day, or per week for long periods, so every column stays wide enough to read and touch. */
export function periodColumns(to: string, days: number, dates: string[]) {
  const from = addDays(to, 1 - days);
  const step = days > 31 ? 7 : 1;
  const count = Math.ceil(days / step);
  return Array.from({ length: count }, (_, i) => {
    const end = addDays(to, -step * (count - 1 - i));
    const start = addDays(end, 1 - step);
    return { start: start < from ? from : start, end, n: dates.filter((d) => d >= from && d >= start && d <= end).length };
  });
}
