import { z } from "zod";
import { changeStatus, saveNote } from "@/server/admin";
import { json, readJson } from "@/server/request";
import { staffOnly } from "@/server/session";

const status = z.enum(["new", "confirmed", "collected", "ready", "cancelled"]);
const input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status"), from: status, to: status }),
  z.object({ action: z.literal("note"), note: z.string().trim().max(1000, "Use 1,000 characters or fewer") }),
]);

export const POST = staffOnly<{ id: string }>(async ({ req, db, admin, params }) => {
  const p = input.safeParse(await readJson(req));
  if (!p.success) return json({ message: p.error.issues[0]?.message ?? "Try again." }, 400);
  if (p.data.action === "note")
    return (await saveNote(db, admin, params.id, p.data.note)) ? json({ ok: true }) : json({ message: "This booking was not found." }, 404);
  const r = await changeStatus(db, admin, params.id, p.data.from, p.data.to);
  if (r === "ok") return json({ ok: true });
  if (r === "missing") return json({ message: "This booking was not found." }, 404);
  if (r === "changed") return json({ message: "Someone else already changed this booking. The page now shows the latest status." }, 409);
  return json({ message: "This booking cannot move to that status." }, 409);
});
