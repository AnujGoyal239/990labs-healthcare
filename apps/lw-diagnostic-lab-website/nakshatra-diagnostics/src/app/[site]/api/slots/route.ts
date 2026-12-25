import { getDb } from "@/db/client";
import { json, siteFrom } from "@/server/request";
import { getAvailability } from "@/server/slots";

export async function GET(req: Request, { params }: { params: Promise<{ site: string }> }) {
  const site = await siteFrom(params);
  const mode = new URL(req.url).searchParams.get("mode");
  if (!site || (mode !== "home" && mode !== "lab")) return json({ error: "Not found" }, 404);
  return json({ days: await getAvailability(await getDb(), site, mode) });
}
