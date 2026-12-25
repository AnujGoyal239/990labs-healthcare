import { siteById } from "../../../../../sites";
import { getDb } from "@/db/client";
import { json } from "@990labs/core/server/request";
import { getAvailability } from "@/server/slots";

export async function GET(req: Request, { params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  const mode = new URL(req.url).searchParams.get("mode");
  if (!site || (mode !== "home" && mode !== "lab")) return json({ error: "Not found" }, 404);
  return json({ days: await getAvailability(await getDb(), site, mode) });
}
