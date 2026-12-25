import { z } from "zod";
import { json, readJson } from "@990labs/core/server/request";
import { staffOnly } from "@/server/session";
import { getAvailability } from "@/server/slots";

export const POST = staffOnly(async ({ req, db, site }) => {
  const p = z.object({ mode: z.enum(["home", "lab"]) }).safeParse(await readJson(req));
  if (!p.success) return json({ message: "Choose home or lab." }, 400);
  return json({ days: await getAvailability(db, site, p.data.mode, new Date(), true) });
});
