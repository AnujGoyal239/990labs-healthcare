import { z } from "zod";
import { listPatients } from "@/server/portal";
import { json, readJson } from "@990labs/core/server/request";
import { staffOnly } from "@/server/session";

const input = z.object({ q: z.string().trim().max(80), limit: z.number().int().min(1).max(500) });

/** POST, not GET, so a searched name or phone number never appears in a web address or log. */
export const POST = staffOnly(async ({ req, db, admin }) => {
  const p = input.safeParse(await readJson(req));
  if (!p.success) return json({ message: "Check the search and try again." }, 400);
  return json(await listPatients(db, admin.siteId, p.data.q, p.data.limit));
});
