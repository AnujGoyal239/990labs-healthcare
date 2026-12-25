import { cookies } from "next/headers";
import { getDb } from "@/db/client";
import { logout } from "@/server/admin";
import { json, sameOrigin } from "@/server/request";
import { COOKIE } from "@/server/session";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ message: "Open the admin page and try again." }, 403);
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await logout(await getDb(), token);
  jar.delete(COOKIE);
  return json({ ok: true });
}
