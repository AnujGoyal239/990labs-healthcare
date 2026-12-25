import { siteById } from "../../../../../sites";
import { z } from "zod";
import { getDb } from "@/db/client";
import { allow } from "@990labs/core/server/rate-limit";
import { reportDetailsMatch, reportLink } from "@/server/report";
import { clientAddress, json, readJson, sameOrigin } from "@990labs/core/server/request";

const input = z.object({ id: z.string().max(60), code: z.string().max(60) });

export async function POST(req: Request, { params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site?.demo) return json({ message: "Not found" }, 404);
  if (!sameOrigin(req)) return json({ message: "Open the lab's website and try again." }, 403);
  if (!(await allow(await getDb(), `report:${site.id}`, clientAddress(req.headers), 10, 10)))
    return json({ message: "Too many tries. Wait 10 minutes, then try again." }, 429);
  const parsed = input.safeParse(await readJson(req));
  if (!parsed.success || !reportDetailsMatch(site, parsed.data.id, parsed.data.code))
    return json({ message: "We could not find a report with these details. Check both and try again." }, 404);
  return json({ url: reportLink(site.id) });
}
