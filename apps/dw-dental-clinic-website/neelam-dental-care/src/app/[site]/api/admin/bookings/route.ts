import { json, readJson } from "@990labs/core/server/request";
import { filterSchema, listAppointments } from "@/server/admin";
import { staffOnly } from "@/server/session";

/** POST, not GET, so a searched name or phone number never appears in a web address or log. */
export const POST = staffOnly(async ({ req, db, admin }) => {
  const f = filterSchema.safeParse(await readJson(req));
  return f.success ? json(await listAppointments(db, admin.siteId, f.data)) : json({ message: "Check the filters and try again." }, 400);
});
