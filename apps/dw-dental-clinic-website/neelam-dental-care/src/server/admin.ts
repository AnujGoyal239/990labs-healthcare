import { and, asc, count, desc, eq, gt, ilike, lt, or, type SQL } from "drizzle-orm";
import { z } from "zod";
import type { PersonList } from "@990labs/core/admin/patient-board";
import { groupPeople, likeText, personKey, phoneDigits } from "@990labs/core/lib/people";
import { periodColumns, tally } from "@990labs/core/lib/stats";
import { addDays, formatDay, formatTime, indiaDay, indiaTime } from "@990labs/core/lib/time";
import type { Admin } from "@990labs/core/server/auth";
import type { SiteConfig } from "../../sites/types.ts";
import type { Db } from "../db/client.ts";
import { adminUser, appointment, appointmentEvent, leave, practitioner, schedule, treatment, type Status } from "../db/schema.ts";
import { canChange, needsStart, statusLabel } from "../lib/status.ts";
import { during, kept, statusToken } from "./appointments.ts";
import type { WorkRow } from "../lib/diary.ts";

const fields = {
  id: appointment.id, publicId: appointment.publicId, name: appointment.patientName, mobile: appointment.patientMobile, returning: appointment.returning,
  under18: appointment.under18, guardian: appointment.guardianName, urgent: appointment.urgent, status: appointment.status, treatmentId: appointment.treatmentId, treatment: treatment.name,
  dentistId: appointment.practitionerId, dentist: practitioner.name, start: appointment.start, end: appointment.end, createdAt: appointment.createdAt,
};
const visits = (db: Db) => db.select(fields).from(appointment)
  .innerJoin(treatment, and(eq(treatment.siteId, appointment.siteId), eq(treatment.id, appointment.treatmentId)))
  .innerJoin(practitioner, and(eq(practitioner.siteId, appointment.siteId), eq(practitioner.id, appointment.practitionerId)));
export type Visit = Awaited<ReturnType<typeof visits>>[number];
const isId = (v: string) => z.uuid().safeParse(v).success;

export const filterSchema = z.object({
  q: z.string().trim().max(80).default(""),
  date: z.union([z.literal(""), z.iso.date()]).default(""),
  dentist: z.string().max(40).default(""),
  status: z.enum(["", "requested", "confirmed", "completed", "cancelled", "no_show"]).default(""),
  limit: z.number().int().min(1).max(500).default(50),
});
export type Filter = z.output<typeof filterSchema>;
export const noFilter: Filter = { q: "", date: "", dentist: "", status: "", limit: 50 };

export async function listAppointments(db: Db, siteId: string, f: Filter, now = new Date()) {
  const mine = eq(appointment.siteId, siteId);
  const where: (SQL | undefined)[] = [mine];
  if (f.status) where.push(eq(appointment.status, f.status));
  if (f.dentist) where.push(eq(appointment.practitionerId, f.dentist));
  if (f.date) where.push(during(f.date, f.date));
  if (f.q) {
    const digits = phoneDigits(f.q);
    where.push(or(ilike(appointment.patientName, likeText(f.q)), ilike(appointment.publicId, likeText(f.q)), digits ? ilike(appointment.patientMobile, likeText(digits)) : undefined));
  }
  const today = indiaDay(now);
  const [rows, [matches], [todays], [waiting]] = await Promise.all([
    visits(db).where(and(...where)).orderBy(desc(appointment.createdAt), desc(appointment.id)).limit(f.limit),
    db.select({ n: count() }).from(appointment).where(and(...where)),
    db.select({ n: count() }).from(appointment).where(and(mine, kept, during(today, today))),
    db.select({ n: count() }).from(appointment).where(and(mine, eq(appointment.status, "requested"))),
  ]);
  return {
    rows: rows.map(({ start, end, createdAt, ...r }) => ({ ...r, start: start.toISOString(), end: end.toISOString(), createdAt: createdAt.toISOString() })),
    matches: matches?.n ?? 0, today, summary: { today: todays?.n ?? 0, waiting: waiting?.n ?? 0 },
  };
}
export type AppointmentList = Awaited<ReturnType<typeof listAppointments>>;

/** Everything on the first admin page. */
export async function dashboard(db: Db, siteId: string, now = new Date()) {
  const today = indiaDay(now);
  const mine = eq(appointment.siteId, siteId);
  const [todays, waiting, week] = await Promise.all([
    visits(db).where(and(mine, kept, during(today, today))).orderBy(asc(appointment.start), asc(appointment.practitionerId)),
    visits(db).where(and(mine, eq(appointment.status, "requested"))).orderBy(desc(appointment.urgent), asc(appointment.start)),
    db.select({ start: appointment.start }).from(appointment).where(and(mine, kept, during(today, addDays(today, 6)))),
  ]);
  const per = tally(week.map((w) => indiaDay(w.start)));
  const next = todays.find((v) => v.end > now && (v.status === "requested" || v.status === "confirmed"));
  return {
    today, visits: todays, waiting, urgent: waiting.filter((w) => w.urgent).length, next: next?.start ?? null,
    toClose: todays.filter((v) => v.status === "confirmed" && v.end <= now).length,
    week: Array.from({ length: 7 }, (_, i) => addDays(today, i)).map((day) => ({ day, n: per.get(day) ?? 0 })),
  };
}

export interface Column { id: string; name: string; work: WorkRow | null; away: boolean; visits: Visit[] }
/** One day, one column for each dentist. */
export async function dayDiary(db: Db, siteId: string, day: string): Promise<Column[]> {
  const from = indiaTime(day, "00:00");
  const to = indiaTime(addDays(day, 1), "00:00");
  const weekday = new Date(day + "T00:00:00Z").getUTCDay();
  const [people, work, away, booked] = await Promise.all([
    db.select().from(practitioner).where(eq(practitioner.siteId, siteId)).orderBy(asc(practitioner.name)),
    db.select().from(schedule).where(and(eq(schedule.siteId, siteId), eq(schedule.weekday, weekday))),
    db.select().from(leave).where(and(eq(leave.siteId, siteId), lt(leave.start, to), gt(leave.end, from))),
    visits(db).where(and(eq(appointment.siteId, siteId), kept, during(day, day))).orderBy(asc(appointment.start)),
  ]);
  return people.map((p) => ({ id: p.id, name: p.name, active: p.active, work: work.find((w) => w.practitionerId === p.id) ?? null, away: away.some((l) => l.practitionerId === p.id), visits: booked.filter((b) => b.dentistId === p.id) }))
    .filter((p) => p.active || p.visits.length);
}

const place = (v: string, names: Map<string, string>) => {
  const [at, who] = v.split("|");
  return `${formatDay(at!)}, ${formatTime(at!)} with ${names.get(who!) ?? "a former dentist"}`;
};

export async function appointmentDetail(db: Db, siteId: string, id: string) {
  if (!isId(id)) return null;
  const mine = and(eq(appointment.id, id), eq(appointment.siteId, siteId));
  const [[a], [more], events, people] = await Promise.all([
    visits(db).where(mine),
    db.select({ anyDentist: appointment.anyDentist, patientNote: appointment.patientNote, note: appointment.internalNote, consentAt: appointment.consentAt, key: appointment.idempotencyKey }).from(appointment).where(mine),
    db.select({ id: appointmentEvent.id, type: appointmentEvent.eventType, from: appointmentEvent.oldValue, to: appointmentEvent.newValue, at: appointmentEvent.createdAt, adminId: appointmentEvent.adminId, by: adminUser.email })
      .from(appointmentEvent).innerJoin(appointment, eq(appointment.id, appointmentEvent.appointmentId)).leftJoin(adminUser, eq(adminUser.id, appointmentEvent.adminId)).where(mine).orderBy(asc(appointmentEvent.id)),
    db.select({ id: practitioner.id, name: practitioner.name }).from(practitioner).where(eq(practitioner.siteId, siteId)),
  ]);
  if (!a || !more) return null;
  const names = new Map(people.map((p) => [p.id, p.name]));
  const { key, ...rest } = more;
  return {
    ...a, ...rest,
    // Staff can send the patient their private status link again.
    patientPath: `/booking/${statusToken(siteId, key)}`,
    events: events.map((e) => ({
      id: e.id, at: e.at, by: e.by ?? (e.type === "created" ? "the patient, online" : "a removed login"),
      text: e.type === "moved" ? `Moved from ${place(e.from!, names)} to ${place(e.to, names)}` : e.type === "created" ? (e.to === "confirmed" ? "Added by staff" : "Request received") : statusLabel[e.to as Status],
    })),
  };
}

export type ChangeResult = "ok" | "missing" | "changed" | "not_allowed" | "too_early";
/** `from` is what the staff member saw. If a colleague changed it first, nothing is overwritten. */
export async function changeStatus(db: Db, admin: Admin, id: string, from: Status, to: Status, now = new Date()): Promise<ChangeResult> {
  if (!isId(id)) return "missing";
  return db.transaction(async (tx) => {
    const mine = and(eq(appointment.id, id), eq(appointment.siteId, admin.siteId));
    const [row] = await tx.select({ status: appointment.status, start: appointment.start }).from(appointment).where(mine).for("update");
    if (!row) return "missing";
    if (row.status !== from) return "changed";
    if (!canChange(from, to)) return "not_allowed";
    if (needsStart(to) && row.start > now) return "too_early";
    await tx.update(appointment).set({ status: to }).where(mine);
    await tx.insert(appointmentEvent).values({ appointmentId: id, eventType: "status", oldValue: from, newValue: to, adminId: admin.id, createdAt: now });
    return "ok";
  });
}

export async function saveNote(db: Db, admin: Admin, id: string, note: string): Promise<boolean> {
  if (!isId(id)) return false;
  const done = await db.update(appointment).set({ internalNote: note }).where(and(eq(appointment.id, id), eq(appointment.siteId, admin.siteId))).returning({ id: appointment.id });
  return done.length === 1;
}

export async function listPatients(db: Db, siteId: string, q = "", limit = 50): Promise<PersonList> {
  const found = groupPeople(await visits(db).where(eq(appointment.siteId, siteId)).orderBy(desc(appointment.start), desc(appointment.id)), q);
  return {
    matches: found.length, returning: found.filter((p) => p.visits.length > 1).length,
    rows: found.slice(0, limit).map(({ latest: p, visits: v }) => ({ id: p.id, name: p.name, detail: p.under18 ? `Under 18, ${p.mobile}` : p.mobile, visits: v.length, last: p.start.toISOString(), aside: p.treatment })),
  };
}

/** Opened by an appointment's id, so no name or phone number appears in the web address. */
export async function patientDetail(db: Db, siteId: string, id: string) {
  if (!isId(id)) return null;
  const [one] = await visits(db).where(and(eq(appointment.siteId, siteId), eq(appointment.id, id)));
  if (!one) return null;
  const same = await visits(db).where(and(eq(appointment.siteId, siteId), eq(appointment.patientMobile, one.mobile))).orderBy(desc(appointment.start), desc(appointment.id));
  const others = new Map(same.filter((v) => personKey(v) !== personKey(one)).map((v) => [personKey(v), { id: v.id, name: v.name }]));
  const mine = same.filter((v) => personKey(v) === personKey(one));
  return { name: one.name, mobile: one.mobile, under18: mine[0]!.under18, guardian: mine.find((v) => v.guardian)?.guardian ?? null, visits: mine, family: [...others.values()] };
}

/** Counts for the last `days` days by appointment date. */
export async function insights(db: Db, site: SiteConfig, days: number, now = new Date()) {
  const to = indiaDay(now);
  const from = addDays(to, 1 - days);
  const all = await visits(db).where(and(eq(appointment.siteId, site.id), during(from, to)));
  const held = all.filter((v) => v.status !== "cancelled");
  const top = (keys: string[]) => [...tally(keys)].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
  return {
    from, to, columns: periodColumns(to, days, held.map((v) => indiaDay(v.start))), total: held.length, cancelled: all.length - held.length,
    noShow: held.filter((v) => v.status === "no_show").length, fresh: held.filter((v) => !v.returning).length,
    treatments: top(held.map((v) => v.treatment)), dentists: top(held.map((v) => v.dentist)),
    hours: top(held.map((v) => new Date(v.start.getTime() + 330 * 60_000).toISOString().slice(11, 13))).map((h) => ({ hour: Number(h.name), n: h.n })).sort((a, b) => a.hour - b.hour),
  };
}
