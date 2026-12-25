import { and, eq } from "drizzle-orm";
import { booking } from "@/db/schema";
import { bookingSchema } from "@/lib/booking-schema";
import { createBooking } from "@/server/bookings";
import { json, readJson } from "@990labs/core/server/request";
import { staffOnly } from "@/server/session";

/** Staff book for a patient. The same price, place and slot rules apply as on the website. */
export const POST = staffOnly(async ({ req, db, admin, site }) => {
  const p = bookingSchema.safeParse(await readJson(req));
  if (!p.success) return json({ message: p.error.issues[0]?.message ?? "Check the details and try again." }, 400);
  const r = await createBooking(db, site, p.data, new Date(), admin.id);
  if (!r.ok) return json({ message: r.problem === "already_saved" ? "This booking was already saved. Find it in the bookings list." : r.message }, 409);
  const [b] = await db.select({ id: booking.id }).from(booking).where(and(eq(booking.siteId, admin.siteId), eq(booking.publicId, r.publicId)));
  return json({ id: b!.id }, 201);
});
