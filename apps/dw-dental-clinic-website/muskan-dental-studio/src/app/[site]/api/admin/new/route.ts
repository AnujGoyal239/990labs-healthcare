import { and, eq } from "drizzle-orm";
import { json, readJson } from "@990labs/core/server/request";
import { appointment } from "@/db/schema";
import { requestSchema } from "@/lib/request-schema";
import { createAppointment } from "@/server/appointments";
import { staffOnly } from "@/server/session";

/** Staff book for a patient. The same rules for times, leave and guardians apply as on the website. */
export const POST = staffOnly(async ({ req, db, admin, site }) => {
  const p = requestSchema.safeParse(await readJson(req));
  if (!p.success) return json({ message: p.error.issues[0]?.message ?? "Check the details and try again." }, 400);
  const r = await createAppointment(db, site, p.data, new Date(), admin.id);
  if (!r.ok) return json({ message: r.problem === "already_saved" ? "This booking was already saved. Find it in the bookings list." : r.problem === "taken" ? "This time is already taken. Choose another time." : r.message }, 409);
  const [a] = await db.select({ id: appointment.id }).from(appointment).where(and(eq(appointment.siteId, admin.siteId), eq(appointment.publicId, r.publicId)));
  return json({ id: a!.id }, 201);
});
