import { and, eq, like, notInArray } from "drizzle-orm";
import { addDays, indiaTime } from "@990labs/core/lib/time";
import { sites } from "../../sites/index.ts";
import { treatmentIds, treatments } from "../../sites/treatments.ts";
import type { Db } from "./client.ts";
import { leave, practitioner, schedule, site, treatment } from "./schema.ts";

/** Copies treatments, dentists, working hours and leave from the settings file. Appointments are never changed. */
export async function syncClinic(db: Db, list = sites) {
  await db.transaction(async (tx) => {
    for (const s of list) {
      const row = { name: s.name, config: s, demo: s.demo };
      await tx.insert(site).values({ id: s.id, ...row }).onConflictDoUpdate({ target: site.id, set: row });
      for (const id of treatmentIds) {
        const t = treatments[id];
        const { minutes, price } = s.treatments[id];
        const v = {
          name: t.name, category: t.group, content: t, duration: minutes, active: true,
          priceType: price?.kind ?? ("none" as const), startingPrice: price?.kind === "from" ? Math.round(price.rupees * 100) : null,
        };
        await tx.insert(treatment).values({ siteId: s.id, id, ...v }).onConflictDoUpdate({ target: [treatment.siteId, treatment.id], set: v });
      }
      await tx.update(treatment).set({ active: false }).where(and(eq(treatment.siteId, s.id), notInArray(treatment.id, treatmentIds)));

      for (const d of s.dentists) {
        const v = { name: d.name, qualification: d.qualification, registrationNo: d.registration, languages: d.languages, treatmentIds: d.treats === "all" ? treatmentIds : d.treats, active: true };
        await tx.insert(practitioner).values({ siteId: s.id, id: d.id, ...v }).onConflictDoUpdate({ target: [practitioner.siteId, practitioner.id], set: v });
      }
      await tx.update(practitioner).set({ active: false }).where(and(eq(practitioner.siteId, s.id), notInArray(practitioner.id, s.dentists.map((d) => d.id))));

      await tx.delete(schedule).where(eq(schedule.siteId, s.id));
      const week = s.dentists.flatMap((d) => d.week.flatMap((w, weekday) => (w ? [{ siteId: s.id, practitionerId: d.id, weekday, ...w }] : [])));
      if (week.length) await tx.insert(schedule).values(week);

      // Only leave from the settings file is replaced. The demo's own leave stays.
      const mine = `settings:${s.id}:`;
      await tx.delete(leave).where(and(eq(leave.siteId, s.id), like(leave.id, `${mine}%`)));
      const away = s.dentists.flatMap((d) => d.leave.map((l, i) => ({ id: `${mine}${d.id}:${i}`, siteId: s.id, practitionerId: d.id, start: indiaTime(l.from, "00:00"), end: indiaTime(addDays(l.to, 1), "00:00") })));
      if (away.length) await tx.insert(leave).values(away);
    }
  });
}
