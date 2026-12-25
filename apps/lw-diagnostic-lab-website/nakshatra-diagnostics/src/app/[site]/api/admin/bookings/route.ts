import { filterSchema, listBookings } from "@/server/admin";
import { json, readJson } from "@990labs/core/server/request";
import { staffOnly } from "@/server/session";

/** POST, not GET, so a searched name or phone number never appears in a web address or log. */
export const POST = staffOnly(async ({ req, db, admin }) => {
  const f = filterSchema.safeParse(await readJson(req));
  if (!f.success) return json({ message: "Check the filters and try again." }, 400);
  return json(await listBookings(db, admin.siteId, f.data));
});
