import { cookies } from "next/headers";
import { z } from "zod";
import type { AnyDb } from "../db/connect.ts";
import { emailField, passwordField } from "../lib/fields.ts";
import type { BaseSite } from "../lib/site.ts";
import { SESSION_HOURS, addStaff, adminFromToken, changePassword, login, logout, removeStaff, type Admin } from "./auth.ts";
import { allow } from "./rate-limit.ts";
import { clientAddress, json, readJson, sameOrigin } from "./request.ts";

const loginInput = z.object({ email: z.string().max(200), password: z.string().max(200) });
const staffInput = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add"), email: emailField, password: passwordField }),
  z.object({ action: z.literal("remove"), id: z.string().max(80) }),
  z.object({ action: z.literal("password"), current: z.string().min(1, "Enter your current password").max(200), next: passwordField }),
]);

type Ctx<P> = { params: Promise<P & { site: string }> };

/** Staff login for one app. The cookie is named after the app and site, so demos open side by side do not log each other out. */
export function createSession<S extends BaseSite, D extends AnyDb>({ app, brand, siteById, getDb }: { app: string; brand: S; siteById: (id: string) => S | undefined; getDb: () => Promise<D> }) {
  const COOKIE = `${app}_admin_${brand.id}`;
  const options = {
    httpOnly: true, sameSite: "strict" as const, path: "/", maxAge: SESSION_HOURS * 3600,
    // Hosted sites always use https. Local work uses plain http.
    secure: process.env.NODE_ENV === "production" && process.env.APP_LOCAL_DB !== "1",
  };

  async function currentAdmin(siteId: string): Promise<Admin | null> {
    const token = (await cookies()).get(COOKIE)?.value;
    return token ? adminFromToken(await getDb(), siteId, token) : null;
  }

  /** Every admin request passes through here: right website, signed in, and signed in to this business. */
  function staffOnly<P = unknown>(run: (a: { req: Request; db: D; admin: Admin; site: S; params: P & { site: string } }) => Promise<Response>) {
    return async (req: Request, ctx: Ctx<P>) => {
      const params = await ctx.params;
      const site = siteById(params.site);
      if (!site) return json({ message: "Not found" }, 404);
      if (!sameOrigin(req)) return json({ message: "Open the admin page and try again." }, 403);
      const admin = await currentAdmin(site.id);
      if (!admin) return json({ message: "Log in again to continue.", login: true }, 401);
      return run({ req, db: await getDb(), admin, site, params });
    };
  }

  async function loginRoute(req: Request, { params }: Ctx<unknown>) {
    const site = siteById((await params).site);
    if (!site) return json({ message: "Not found" }, 404);
    if (!sameOrigin(req)) return json({ message: "Open the login page and try again." }, 403);
    const parsed = loginInput.safeParse(await readJson(req));
    if (!parsed.success) return json({ message: "Enter your email and password." }, 400);
    const db = await getDb();
    const who = clientAddress(req.headers);
    const email = parsed.data.email.trim().toLowerCase();
    const [a, b] = [await allow(db, `login:${site.id}`, who, 20, 15), await allow(db, `login-user:${site.id}`, `${who}\n${email}`, 6, 15)];
    if (!a || !b) return json({ message: "Too many tries. Wait 15 minutes, then try again." }, 429);
    const token = await login(db, site.id, email, parsed.data.password);
    if (!token) return json({ message: "The email or password is not right. Check both and try again." }, 401);
    (await cookies()).set(COOKIE, token, options);
    return json({ ok: true });
  }

  async function logoutRoute(req: Request) {
    if (!sameOrigin(req)) return json({ message: "Open the admin page and try again." }, 403);
    const jar = await cookies();
    const token = jar.get(COOKIE)?.value;
    if (token) await logout(await getDb(), token);
    jar.delete(COOKIE);
    return json({ ok: true });
  }

  const staffRoute = staffOnly(async ({ req, db, admin }) => {
    const p = staffInput.safeParse(await readJson(req));
    if (!p.success) return json({ message: p.error.issues[0]?.message ?? "Try again." }, 400);
    if (p.data.action === "remove")
      return (await removeStaff(db, admin, p.data.id)) ? json({ ok: true }) : json({ message: "This login cannot be removed. It may already be gone." }, 409);
    if (p.data.action === "add")
      return (await addStaff(db, admin.siteId, p.data.email, p.data.password)) ? json({ ok: true }) : json({ message: "This email already has a login." }, 409);
    if (!(await allow(db, `password:${admin.siteId}`, admin.id, 6, 15))) return json({ message: "Too many tries. Wait 15 minutes, then try again." }, 429);
    const token = (await cookies()).get(COOKIE)!.value;
    return (await changePassword(db, admin, p.data.current, p.data.next, token)) ? json({ ok: true }) : json({ message: "Your current password is not right. Check it and try again." }, 400);
  });

  return { currentAdmin, staffOnly, loginRoute, logoutRoute, staffRoute };
}
