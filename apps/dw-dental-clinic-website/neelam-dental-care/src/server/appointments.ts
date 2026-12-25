import { randomUUID } from "node:crypto";
import { and, asc, eq, gt, inArray, lt, ne } from "drizzle-orm";
import { keyed, sha256 } from "@990labs/core/lib/secrets";
import { addDays, indiaDay, indiaTime } from "@990labs/core/lib/time";
import { readableId, uniqueError } from "@990labs/core/server/ids";
import type { TreatmentId } from "../../sites/treatments.ts";
import type { SiteConfig } from "../../sites/types.ts";
import type { Db } from "../db/client.ts";
import { appointment, appointmentEvent, practitioner, treatment } from "../db/schema.ts";
import { fits } from "../lib/diary.ts";
import { ANY, type AppointmentRequest } from "../lib/request-schema.ts";
import { earliest, readDiaries } from "./availability.ts";

export type Problem = "taken" | "closed" | "dentist" | "already_saved";
export type RequestResult =
  | { ok: true; token: string; publicId: string; repeated: boolean }
  | { ok: false; problem: Problem; message: string; token?: string };

/** The same request always gets the same link, so a retry can be answered safely. */
export const statusToken = (siteId: string, key: string) => keyed("status-link", `${siteId}\n${key}`);

class Refuse extends Error {
  problem: Problem;
  constructor(problem: Problem, message: string) { super(message); this.problem = problem; }
}

/** Locks dentists in a fixed order. Every change to a diary holds this lock, so two saves can never overlap. */
export const lockDentists = (tx: Db, siteId: string, ids: string[]) =>
  tx.select({ id: practitioner.id }).from(practitioner).where(and(eq(practitioner.siteId, siteId), inArray(practitioner.id, ids))).orderBy(asc(practitioner.id)).for("update");

/** Picks who takes an exact time. With several free, the one with fewer appointments that day. */
export async function findDentist(tx: Db, site: SiteConfig, what: { treatment: TreatmentId; dentist: string; start: Date }, opts: { now: Date; staff: boolean; ignore?: string }): Promise<{ id: string; end: Date }> {
  const { start } = what;
  const end = new Date(start.getTime() + site.treatments[what.treatment].minutes * 60_000);
  const day = indiaDay(start);
  const onGrid = (start.getTime() - indiaTime(day, "00:00").getTime()) % (site.slotStep * 60_000) === 0;
  if (!onGrid || start < earliest(site, opts.staff, opts.now) || day >= addDays(indiaDay(opts.now), site.daysShown))
    throw new Refuse("closed", "This time has passed or is no longer offered. Choose another time.");
  const diaries = await readDiaries(tx, site, what, indiaTime(day, "00:00"), indiaTime(addDays(day, 1), "00:00"), opts.ignore);
  if (!diaries.length) throw new Refuse("dentist", "This dentist does not do this treatment. Choose another dentist.");
  const working = diaries.filter((d) => fits(d.week, d.leave, day, { start, end }));
  if (!working.length) throw new Refuse("closed", "The dentist is not available at this time. Choose another time.");
  const free = working.filter((d) => fits(d.week, d.visits, day, { start, end })).sort((a, b) => a.visits.length - b.visits.length || a.id.localeCompare(b.id));
  if (!free.length) throw new Refuse("taken", "Someone just took this time. Your details are still here. Choose another time.");
  return { id: free[0]!.id, end };
}

/** Give `adminId` when staff add an appointment. Those are confirmed at once. */
export async function createAppointment(db: Db, site: SiteConfig, input: AppointmentRequest, now = new Date(), adminId: string | null = null): Promise<RequestResult> {
  const token = statusToken(site.id, input.key);
  const requestHash = sha256(JSON.stringify(input));
  const findRepeat = async (on: Db): Promise<RequestResult | null> => {
    const [old] = await on.select({ publicId: appointment.publicId, requestHash: appointment.requestHash }).from(appointment).where(and(eq(appointment.siteId, site.id), eq(appointment.idempotencyKey, input.key)));
    if (!old) return null;
    return old.requestHash === requestHash
      ? { ok: true, token, publicId: old.publicId, repeated: true }
      : { ok: false, problem: "already_saved", token, message: "Your first request was already saved. Open it, or call the clinic to change it." };
  };

  for (let attempt = 0; ; attempt++) {
    try {
      return await db.transaction(async (t) => {
        const tx = t as unknown as Db;
        await lockDentists(tx, site.id, input.dentist === ANY ? site.dentists.map((d) => d.id) : [input.dentist]);
        const repeat = await findRepeat(tx);
        if (repeat) return repeat;

        const start = new Date(input.start);
        const chosen = await findDentist(tx, site, { treatment: input.treatment, dentist: input.dentist, start }, { now, staff: adminId !== null });
        const id = randomUUID();
        const publicId = readableId(site.bookingPrefix);
        const status = adminId ? ("confirmed" as const) : ("requested" as const);
        await tx.insert(appointment).values({
          id, siteId: site.id, publicId, accessTokenHash: sha256(token), idempotencyKey: input.key, requestHash,
          treatmentId: input.treatment, practitionerId: chosen.id, anyDentist: input.dentist === ANY, urgent: input.urgent,
          patientName: input.name, patientMobile: input.mobile, returning: input.visit === "returning",
          under18: input.age === "under18", guardianName: input.age === "under18" ? input.guardian : null, patientNote: input.note,
          start, end: chosen.end, status, consentAt: now, createdAt: now,
        });
        await tx.insert(appointmentEvent).values({ appointmentId: id, eventType: "created", oldValue: null, newValue: status, adminId, createdAt: now });
        return { ok: true as const, token, publicId, repeated: false };
      });
    } catch (e) {
      if (e instanceof Refuse) return { ok: false, problem: e.problem, message: e.message };
      if (uniqueError(e) === null) throw e;
      const repeat = await findRepeat(db);
      if (repeat) return repeat;
      if (attempt >= 4) throw e; // Otherwise the readable ID clashed: try a new one.
    }
  }
}

export type MoveResult = { ok: true } | { ok: false; reason: "missing" | "not_allowed" | "changed" | Problem; message: string };

/** Moves an appointment. The new time is checked and held before the old one is released, in one step. */
export async function moveAppointment(db: Db, site: SiteConfig, adminId: string, id: string, to: { dentist: string; start: string }, now = new Date()): Promise<MoveResult> {
  const mine = and(eq(appointment.id, id), eq(appointment.siteId, site.id));
  try {
    return await db.transaction(async (t) => {
      const tx = t as unknown as Db;
      await lockDentists(tx, site.id, site.dentists.map((d) => d.id));
      const [a] = await tx.select().from(appointment).where(mine).for("update");
      if (!a) return { ok: false as const, reason: "missing" as const, message: "This appointment was not found." };
      if (a.status !== "requested" && a.status !== "confirmed") return { ok: false as const, reason: "not_allowed" as const, message: "Only requested and confirmed appointments can move." };
      const start = new Date(to.start);
      const chosen = await findDentist(tx, site, { treatment: a.treatmentId as TreatmentId, dentist: to.dentist, start }, { now, staff: true, ignore: a.id });
      if (chosen.id === a.practitionerId && start.getTime() === a.start.getTime()) return { ok: true as const };
      await tx.update(appointment).set({ practitionerId: chosen.id, start, end: chosen.end }).where(mine);
      const place = (who: string, at: Date) => `${at.toISOString()}|${who}`;
      await tx.insert(appointmentEvent).values({ appointmentId: id, eventType: "moved", oldValue: place(a.practitionerId, a.start), newValue: place(chosen.id, start), adminId, createdAt: now });
      return { ok: true as const };
    });
  } catch (e) {
    if (e instanceof Refuse) return { ok: false, reason: e.problem, message: e.problem === "taken" ? "This time is already taken. Choose another time." : e.message };
    throw e;
  }
}

/** Finds a request by its private link. The phone number and notes are left out on purpose. */
export async function byToken(db: Db, siteId: string, token: string) {
  const [row] = await db
    .select({
      id: appointment.id, publicId: appointment.publicId, name: appointment.patientName, status: appointment.status, urgent: appointment.urgent,
      treatmentId: appointment.treatmentId, treatment: treatment.name, dentist: practitioner.name, start: appointment.start, end: appointment.end,
    })
    .from(appointment)
    .innerJoin(treatment, and(eq(treatment.siteId, appointment.siteId), eq(treatment.id, appointment.treatmentId)))
    .innerJoin(practitioner, and(eq(practitioner.siteId, appointment.siteId), eq(practitioner.id, appointment.practitionerId)))
    .where(and(eq(appointment.siteId, siteId), eq(appointment.accessTokenHash, sha256(token))));
  if (!row) return null;
  const events = await db.select({ type: appointmentEvent.eventType, value: appointmentEvent.newValue, at: appointmentEvent.createdAt }).from(appointmentEvent).where(eq(appointmentEvent.appointmentId, row.id)).orderBy(asc(appointmentEvent.id));
  return { ...row, events };
}

export const during = (from: string, to: string) => and(lt(appointment.start, indiaTime(addDays(to, 1), "00:00")), gt(appointment.end, indiaTime(from, "00:00")));
export const kept = ne(appointment.status, "cancelled");
