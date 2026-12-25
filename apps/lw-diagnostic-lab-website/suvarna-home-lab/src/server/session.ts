import { cookies } from "next/headers";
import { brand } from "../../sites/index.ts";
import type { SiteConfig } from "../../sites/types.ts";
import { getDb } from "@/db/client";
import { SESSION_HOURS, adminFromToken, type Admin } from "./admin";
import { json, sameOrigin, siteFrom } from "./request";
import type { Db } from "@/db/client";

/** Named after the lab, so demos open side by side on one computer do not log each other out. */
export const COOKIE = `lw_admin_${brand.id}`;

export const cookieOptions = {
  httpOnly: true, sameSite: "strict" as const, path: "/", maxAge: SESSION_HOURS * 3600,
  // Hosted sites always use https. Local work uses plain http.
  secure: process.env.NODE_ENV === "production" && process.env.LW_LOCAL_DB !== "1",
};

export async function currentAdmin(siteId: string): Promise<Admin | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? adminFromToken(await getDb(), siteId, token) : null;
}

type Ctx<P> = { params: Promise<P & { site: string }> };

/** Every admin request passes through here: right website, signed in, and signed in to this lab. */
export function staffOnly<P = unknown>(run: (a: { req: Request; db: Db; admin: Admin; site: SiteConfig; params: P & { site: string } }) => Promise<Response>) {
  return async (req: Request, ctx: Ctx<P>) => {
    const site = await siteFrom(ctx.params);
    if (!site) return json({ message: "Not found" }, 404);
    if (!sameOrigin(req)) return json({ message: "Open the admin page and try again." }, 403);
    const admin = await currentAdmin(site.id);
    if (!admin) return json({ message: "Log in again to continue.", login: true }, 401);
    return run({ req, db: await getDb(), admin, site, params: await ctx.params });
  };
}
