import { siteById } from "../../sites/index.ts";

/** Private JSON answer that browsers and shared caches must not keep. */
export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

export async function siteFrom(params: Promise<{ site: string }>) {
  return siteById((await params).site) ?? null;
}

/** Only this website's own pages may send changes. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).host === req.headers.get("host"); } catch { return false; }
}

/** Set by the hosting platform. Use a host that overwrites this header, or limits can be avoided. */
export const clientAddress = (h: Headers) => h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

export async function readJson(req: Request, max = 10_000): Promise<unknown> {
  const text = await req.text();
  if (text.length > max) return null;
  try { return JSON.parse(text); } catch { return null; }
}
