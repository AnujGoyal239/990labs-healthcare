import { allow } from "@990labs/core/server/rate-limit";
import { clientAddress, json, readJson, sameOrigin } from "@990labs/core/server/request";
import { siteById } from "../../../../../sites";
import { getDb } from "@/db/client";
import { requestSchema } from "@/lib/request-schema";
import { createAppointment } from "@/server/appointments";

export async function POST(req: Request, { params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) return json({ problem: "not_found" }, 404);
  if (!sameOrigin(req)) return json({ problem: "origin", message: "Open the clinic's website and try again." }, 403);
  const body = await readJson(req);
  try {
    const db = await getDb();
    if (!(await allow(db, `book:${site.id}`, clientAddress(req.headers), 20, 10)))
      return json({ problem: "rate", message: "Too many requests from this connection. Wait 10 minutes, or call the clinic." }, 429);
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) return json({ problem: "invalid", message: parsed.error.issues[0]?.message ?? "Check your details and try again." }, 400);
    const r = await createAppointment(db, site, parsed.data);
    return r.ok ? json({ token: r.token }, 201) : json({ problem: r.problem, message: r.message, token: r.token }, 409);
  } catch (e) {
    // Log only the type of error. Patient details must never reach the logs.
    console.error("Appointment could not be saved:", e instanceof Error ? e.name : "unknown error");
    return json({ problem: "server", message: "Your request was not saved. Nothing you entered is lost. Try again, or message the clinic." }, 500);
  }
}
