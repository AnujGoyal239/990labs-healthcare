import { siteById } from "../../../../../sites";
import { getDb } from "@/db/client";
import { bookingSchema } from "@/lib/booking-schema";
import { createBooking } from "@/server/bookings";
import { allow } from "@990labs/core/server/rate-limit";
import { clientAddress, json, sameOrigin } from "@990labs/core/server/request";

export async function POST(req: Request, { params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) return json({ problem: "not_found" }, 404);
  if (!sameOrigin(req)) return json({ problem: "origin", message: "Open the lab's website and try again." }, 403);

  const text = await req.text();
  if (text.length > 10_000) return json({ problem: "invalid", message: "This request is too large." }, 413);
  let body: unknown;
  try { body = JSON.parse(text); } catch { return json({ problem: "invalid", message: "Check your details and try again." }, 400); }

  try {
    const db = await getDb();
    if (!(await allow(db, `book:${site.id}`, clientAddress(req.headers), 20, 10)))
      return json({ problem: "rate", message: "Too many bookings from this connection. Wait 10 minutes, or contact the lab." }, 429);
    const parsed = bookingSchema.safeParse(body);
    if (!parsed.success)
      return json({ problem: "invalid", message: parsed.error.issues[0]?.message ?? "Check your details and try again.", field: parsed.error.issues[0]?.path[0] }, 400);
    const r = await createBooking(db, site, parsed.data);
    return r.ok ? json({ token: r.token }, 201) : json({ problem: r.problem, message: r.message, token: r.token }, 409);
  } catch (e) {
    // Log only the type of error. Patient details must never reach the logs.
    console.error("Booking could not be saved:", e instanceof Error ? e.name : "unknown error");
    return json({ problem: "server", message: "Your booking was not saved. Nothing you entered is lost. Try again." }, 500);
  }
}
