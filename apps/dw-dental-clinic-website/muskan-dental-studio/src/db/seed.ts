import { randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";
import { hashPassword, sha256 } from "@990labs/core/lib/secrets";
import { addDays, indiaDay, indiaTime, weekday } from "@990labs/core/lib/time";
import { sites } from "../../sites/index.ts";
import type { TreatmentId } from "../../sites/treatments.ts";
import type { SiteConfig } from "../../sites/types.ts";
import { fits, gridFor, type Span, type WorkRow } from "../lib/diary.ts";
import { statusToken } from "../server/appointments.ts";
import type { Db } from "./client.ts";
import { adminUser, appointment, appointmentEvent, leave, rateLimit, site, type Status } from "./schema.ts";
import { syncClinic } from "./sync.ts";

export const DEMO_PASSWORD = "demo-dental-990";
export const demoEmail = (siteId: string) => `admin@${siteId}.example`;

type Demo = [name: string, dayOffset: number, status: Status, treatment: TreatmentId, more?: { guardian?: string; urgent?: boolean; returning?: boolean; note?: string }];

/** Fictional people. Phone numbers start with 60000000 so they are easy to spot as made up, and are never dialled. */
const demo: Demo[] = [
  ["Demo Anita Solanki", 1, "requested", "cleaning"],
  ["Demo Rahul Chouhan", 1, "requested", "consultation", { urgent: true, note: "Please call after 5 pm." }],
  ["Demo Myra Jain", 2, "requested", "children", { guardian: "Demo Pallavi Jain" }],
  ["Demo Sameer Khan", 3, "requested", "implant"],
  ["Demo Leela Nair", 1, "confirmed", "filling", { returning: true }],
  ["Demo Vivek Patidar", 2, "confirmed", "root-canal"],
  ["Demo Harpreet Gill", 4, "confirmed", "braces"],
  ["Demo Sudha Tiwari", -1, "completed", "cleaning", { returning: true }],
  ["Demo Omkar Joshi", -2, "completed", "crown", { returning: true }],
  ["Demo Farhan Ali", -3, "completed", "consultation"],
  ["Demo Kiran Mehta", -2, "no_show", "consultation"],
  ["Demo Deepa Rathore", 2, "cancelled", "whitening"],
];
export const PRD_APPOINTMENTS = demo.length;

/** Made-up regular patients, so the calendar, patients and insights have history to show. */
const regulars = ["Demo Usha Pandey", "Demo Nitin Agrawal", "Demo Rukhsana Begum", "Demo Tarun Dubey", "Demo Jyoti Malviya", "Demo Arvind Kothari", "Demo Sneha Bhatt", "Demo Imtiaz Sheikh", "Demo Madhuri Sahu", "Demo Prateek Yadav", "Demo Gurdeep Anand", "Demo Lalita Verma", "Demo Rohit Saxena", "Demo Nandini Rao"];
const firsts = ["Aarti", "Bhavesh", "Charu", "Dinesh", "Ekta", "Feroz", "Geeta", "Harish", "Isha", "Javed", "Kavita"];
const lasts = ["Soni", "Rathi", "Qureshi", "Parmar", "Tiwari", "Gill", "Kulkarni"];
const mix: TreatmentId[] = ["cleaning", "consultation", "filling", "cleaning", "root-canal", "consultation", "crown", "extraction", "cleaning", "whitening", "filling", "braces"];

function history(): Demo[] {
  const rows: Demo[] = [];
  for (let ago = 60; ago >= -8; ago--) {
    const perDay = ago === 0 ? 7 : ago < 0 ? 2 : 1 + ((ago * 5) % 4);
    for (let k = 0; k < perDay; k++) {
      const n = rows.length;
      const status: Status = ago <= 0 ? "confirmed" : n % 17 === 6 ? "cancelled" : n % 13 === 4 ? "no_show" : "completed";
      // Every fourth visit is somebody new.
      if (n % 4 === 1) { rows.push([`Demo ${firsts[n % firsts.length]} ${lasts[Math.floor(n / 4) % lasts.length]}`, -ago, status, mix[(n * 7) % mix.length]!]); continue; }
      rows.push([regulars[(n * 5) % regulars.length]!, -ago, status, mix[(n * 7) % mix.length]!, { returning: true }]);
    }
  }
  return rows;
}

const steps: Record<Status, Status[]> = { requested: ["requested"], confirmed: ["requested", "confirmed"], completed: ["requested", "confirmed", "completed"], cancelled: ["requested", "cancelled"], no_show: ["requested", "confirmed", "no_show"] };

/** One dentist is away for a day in the demo, so that leave can be seen working. Never on a day off. */
export function demoLeaveDay(s: SiteConfig, now: Date): { dentist: string; day: string } | null {
  const d = s.dentists[0];
  if (!d) return null;
  for (let i = 5; i < 12; i++) { const day = addDays(indiaDay(now), i); if (d.week[weekday(day)]) return { dentist: d.id, day }; }
  return null;
}

/** Clears this app's demo and puts the original demo data back. A real client's website is left alone. */
export async function seed(db: Db, now = new Date(), password = DEMO_PASSWORD, list = sites) {
  const demos = list.filter((s) => s.demo);
  await db.transaction(async (tx) => {
    const ids = demos.map((s) => s.id);
    await tx.delete(appointment).where(inArray(appointment.siteId, ids));
    await tx.delete(rateLimit);
    await tx.delete(site).where(inArray(site.id, ids));
  });
  await syncClinic(db, list);
  const passwordHash = await hashPassword(password);

  for (const s of demos) {
    const adminId = randomUUID();
    await db.insert(adminUser).values({ id: adminId, siteId: s.id, email: demoEmail(s.id), passwordHash });
    const away = demoLeaveDay(s, now);
    const off: Span | null = away && { start: indiaTime(away.day, "00:00"), end: indiaTime(addDays(away.day, 1), "00:00") };
    if (away && off) await db.insert(leave).values({ id: `demo:${s.id}`, siteId: s.id, practitionerId: away.dentist, ...off });

    const people = s.dentists.map((d) => ({
      id: d.id, treats: d.treats, busy: off && away?.dentist === d.id ? [off] : ([] as Span[]),
      week: d.week.flatMap((w, day): WorkRow[] => (w ? [{ weekday: day, ...w }] : [])),
    }));
    const rows: (typeof appointment.$inferInsert)[] = [];
    const events: (typeof appointmentEvent.$inferInsert)[] = [];
    for (const [i, [name, offset, status, treatmentId, more = {}]] of [...demo, ...history()].entries()) {
      const minutes = s.treatments[treatmentId].minutes;
      const can = people.filter((p) => p.treats === "all" || p.treats.includes(treatmentId));
      const order = can.map((_, k) => can[(i + k) % can.length]!);
      let found: { who: (typeof people)[number]; span: Span } | undefined;
      // Tries the wanted day, then the next working days. Demo data never overlaps, and never sits in a break or leave.
      for (let shift = 0; shift < 8 && !found; shift++) {
        const day = addDays(indiaDay(now), offset + (offset < 0 ? -shift : shift));
        for (const who of order) {
          const grid = gridFor(who.week, day, s.slotStep, minutes);
          const open = grid.map((_, k) => grid[(k + i * 3) % grid.length]!).map((start) => ({ start, end: new Date(start.getTime() + minutes * 60_000) })).find((span) => fits(who.week, who.busy, day, span));
          if (open) { found = { who, span: open }; break; }
        }
        if (i >= demo.length) break;
      }
      if (!found) continue;
      const { who, span } = found;
      if (status !== "cancelled") who.busy.push(span);
      // On the day itself, earlier appointments are already finished.
      const real: Status = status === "confirmed" && span.end < now ? "completed" : status;
      const created = new Date(Math.min(now.getTime(), span.start.getTime()) - (i < demo.length ? 20 + i * 47 : 26 * 60 + i) * 60_000);
      const id = randomUUID();
      const key = randomUUID();
      const person = i < demo.length ? i + 1 : 20 + regulars.indexOf(name);
      rows.push({
        id, siteId: s.id, publicId: `${s.bookingPrefix}-DEMO${String(i + 1).padStart(2, "0")}`, accessTokenHash: sha256(statusToken(s.id, key)), idempotencyKey: key, requestHash: "seed",
        treatmentId, practitionerId: who.id, anyDentist: i % 2 === 0, urgent: more.urgent ?? false, patientName: name, patientMobile: `60000000${String(person).padStart(2, "0")}`,
        returning: more.returning ?? false, under18: !!more.guardian, guardianName: more.guardian ?? null, patientNote: more.note ?? "", ...span, status: real, consentAt: created, createdAt: created,
      });
      const path = steps[real];
      for (const [n, st] of path.entries()) {
        const last = n === path.length - 1 && (st === "completed" || st === "no_show");
        events.push({ appointmentId: id, eventType: n ? "status" : "created", oldValue: path[n - 1] ?? null, newValue: st, adminId: n ? adminId : null, createdAt: last ? span.end : new Date(created.getTime() + n * 600_000) });
      }
    }
    await db.insert(appointment).values(rows);
    await db.insert(appointmentEvent).values(events);
  }
}
