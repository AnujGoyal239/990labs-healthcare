import { testIds } from "../../../../sites/catalogue";
import { siteFrom } from "@/server/request";

/** Only real client sites have a sitemap. */
export async function GET(_req: Request, { params }: { params: Promise<{ site: string }> }) {
  const site = await siteFrom(params);
  if (!site || site.demo || !site.domain) return new Response("Not found", { status: 404 });
  const paths = ["", "/tests", "/packages", "/book", "/reports", "/about", "/contact", "/privacy", "/terms", ...testIds.map((t) => `/tests/${t}`)];
  const urls = paths.map((p) => `<url><loc>https://${site.domain}${p}</loc></url>`).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, { headers: { "Content-Type": "application/xml" } });
}
