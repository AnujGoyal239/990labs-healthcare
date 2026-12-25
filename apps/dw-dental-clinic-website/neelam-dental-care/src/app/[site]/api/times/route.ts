import { json } from "@990labs/core/server/request";
import { siteById } from "../../../../../sites";
import { isTreatment } from "../../../../../sites/treatments";
import { getDb } from "@/db/client";
import { freeTimes } from "@/server/availability";

export async function GET(req: Request, { params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  const q = new URL(req.url).searchParams;
  const treatment = q.get("treatment");
  const dentist = q.get("dentist") ?? "any";
  if (!site || !isTreatment(treatment) || dentist.length > 40) return json({ error: "Not found" }, 404);
  const days = await freeTimes(await getDb(), site, treatment, dentist);
  // Who is free is staff information. Patients see only the times.
  return json({ days: days.map((d) => ({ ...d, times: d.times.map(({ start, end }) => ({ start, end })) })) });
}
