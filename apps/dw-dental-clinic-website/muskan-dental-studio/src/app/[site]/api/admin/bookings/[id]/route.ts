import { z } from "zod";
import { json, readJson } from "@990labs/core/server/request";
import { changeStatus, saveNote } from "@/server/admin";
import { moveAppointment } from "@/server/appointments";
import { staffOnly } from "@/server/session";

const status = z.enum(["requested", "confirmed", "completed", "cancelled", "no_show"]);
const input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status"), from: status, to: status }),
  z.object({ action: z.literal("move"), dentist: z.string().min(1).max(40), start: z.iso.datetime() }),
  z.object({ action: z.literal("note"), note: z.string().trim().max(1000, "Use 1,000 characters or fewer") }),
]);
const said = { missing: ["This appointment was not found.", 404], changed: ["Someone else already changed this appointment. The page now shows the latest status.", 409], not_allowed: ["This appointment cannot move to that status.", 409], too_early: ["Wait until the appointment starts, then mark it.", 409] } as const;

export const POST = staffOnly<{ id: string }>(async ({ req, db, admin, site, params }) => {
  const p = input.safeParse(await readJson(req));
  if (!p.success) return json({ message: p.error.issues[0]?.message ?? "Try again." }, 400);
  if (!z.uuid().safeParse(params.id).success) return json({ message: said.missing[0] }, 404);
  if (p.data.action === "note") return (await saveNote(db, admin, params.id, p.data.note)) ? json({ ok: true }) : json({ message: said.missing[0] }, 404);
  if (p.data.action === "move") {
    const m = await moveAppointment(db, site, admin.id, params.id, p.data);
    return m.ok ? json({ ok: true }) : json({ message: m.message }, m.reason === "missing" ? 404 : 409);
  }
  const r = await changeStatus(db, admin, params.id, p.data.from, p.data.to);
  return r === "ok" ? json({ ok: true }) : json({ message: said[r][0] }, said[r][1]);
});
