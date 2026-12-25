import { z } from "zod";
import { json, readJson } from "@990labs/core/server/request";
import { treatmentIds, type TreatmentId } from "../../../../../../sites/treatments";
import { freeTimes } from "@/server/availability";
import { staffOnly } from "@/server/session";

const input = z.object({ treatment: z.enum(treatmentIds as [TreatmentId, ...TreatmentId[]]), dentist: z.string().max(40), moving: z.uuid().optional() });
export const POST = staffOnly(async ({ req, db, site }) => {
  const p = input.safeParse(await readJson(req));
  return p.success ? json({ days: await freeTimes(db, site, p.data.treatment, p.data.dentist, { staff: true, ignore: p.data.moving }) }) : json({ message: "Choose a reason first." }, 400);
});
