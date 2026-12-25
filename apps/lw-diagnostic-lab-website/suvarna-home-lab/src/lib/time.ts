/** India has one fixed offset and no daylight saving, so +05:30 is always right. */
const ZONE = "Asia/Kolkata";
const OFFSET = 330 * 60_000;

/** Turns "2026-12-26" and "07:30" in India into an exact moment. */
export const indiaTime = (day: string, hhmm: string) => new Date(`${day}T${hhmm}:00+05:30`);

/** The calendar day in India, as YYYY-MM-DD. */
export const indiaDay = (d: Date) => new Date(d.getTime() + OFFSET).toISOString().slice(0, 10);

export const addDays = (day: string, n: number) =>
  new Date(Date.parse(day + "T00:00:00Z") + n * 86_400_000).toISOString().slice(0, 10);

export const weekday = (day: string) => new Date(day + "T00:00:00Z").getUTCDay();

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { timeZone: ZONE, ...o });
const timeF = fmt({ hour: "numeric", minute: "2-digit", hour12: true });
const dayF = fmt({ weekday: "short", day: "numeric", month: "short" });
const longF = fmt({ weekday: "long", day: "numeric", month: "long" });

const d = (v: Date | string) => new Date(v);
export const formatTime = (v: Date | string) => timeF.format(d(v)).replace(":00", "").replace(/\s/g, " ");
/** "6:30 to 7:30 am", or "11:30 am to 12:30 pm" when the half of the day changes. */
export function formatRange(a: Date | string, b: Date | string) {
  const [x, y] = [formatTime(a), formatTime(b)];
  return x.slice(-2) === y.slice(-2) ? `${x.slice(0, -3)} to ${y}` : `${x} to ${y}`;
}
export const formatDay = (v: Date | string) => dayF.format(d(v));
export const formatLongDay = (v: Date | string) => longF.format(d(v));
/** "07:00" to "7 am" */
export const formatClock = (hhmm: string) => formatTime(indiaTime("2026-01-01", hhmm));
