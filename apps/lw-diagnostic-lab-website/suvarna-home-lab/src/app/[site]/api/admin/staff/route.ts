import { cookies } from "next/headers";
import { z } from "zod";
import { addStaff, changePassword, emailField, passwordField, removeStaff } from "@/server/portal";
import { allow } from "@/server/rate-limit";
import { json, readJson } from "@/server/request";
import { COOKIE, staffOnly } from "@/server/session";

const input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add"), email: emailField, password: passwordField }),
  z.object({ action: z.literal("remove"), id: z.string().max(80) }),
  z.object({ action: z.literal("password"), current: z.string().min(1, "Enter your current password").max(200), next: passwordField }),
]);

export const POST = staffOnly(async ({ req, db, admin }) => {
  const p = input.safeParse(await readJson(req));
  if (!p.success) return json({ message: p.error.issues[0]?.message ?? "Try again." }, 400);
  if (p.data.action === "remove")
    return (await removeStaff(db, admin, p.data.id)) ? json({ ok: true }) : json({ message: "This login cannot be removed. It may already be gone." }, 409);
  if (p.data.action === "add")
    return (await addStaff(db, admin.siteId, p.data.email, p.data.password)) ? json({ ok: true }) : json({ message: "This email already has a login." }, 409);
  if (!(await allow(db, `password:${admin.siteId}`, admin.id, 6, 15))) return json({ message: "Too many tries. Wait 15 minutes, then try again." }, 429);
  const token = (await cookies()).get(COOKIE)!.value;
  return (await changePassword(db, admin, p.data.current, p.data.next, token)) ? json({ ok: true }) : json({ message: "Your current password is not right. Check it and try again." }, 400);
});
