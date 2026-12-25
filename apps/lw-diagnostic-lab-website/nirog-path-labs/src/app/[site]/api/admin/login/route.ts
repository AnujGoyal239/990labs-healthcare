import { cookies } from "next/headers";
import { z } from "zod";
import { getDb } from "@/db/client";
import { login } from "@/server/admin";
import { allow } from "@/server/rate-limit";
import { clientAddress, json, readJson, sameOrigin, siteFrom } from "@/server/request";
import { COOKIE, cookieOptions } from "@/server/session";

const input = z.object({ email: z.string().max(200), password: z.string().max(200) });

export async function POST(req: Request, { params }: { params: Promise<{ site: string }> }) {
  const site = await siteFrom(params);
  if (!site) return json({ message: "Not found" }, 404);
  if (!sameOrigin(req)) return json({ message: "Open the login page and try again." }, 403);
  const parsed = input.safeParse(await readJson(req));
  if (!parsed.success) return json({ message: "Enter your email and password." }, 400);
  const db = await getDb();
  const who = clientAddress(req.headers);
  const email = parsed.data.email.trim().toLowerCase();
  const [a, b] = [await allow(db, `login:${site.id}`, who, 20, 15), await allow(db, `login-user:${site.id}`, `${who}\n${email}`, 6, 15)];
  if (!a || !b) return json({ message: "Too many tries. Wait 15 minutes, then try again." }, 429);
  const token = await login(db, site.id, email, parsed.data.password);
  if (!token) return json({ message: "The email or password is not right. Check both and try again." }, 401);
  (await cookies()).set(COOKIE, token, cookieOptions);
  return json({ ok: true });
}
