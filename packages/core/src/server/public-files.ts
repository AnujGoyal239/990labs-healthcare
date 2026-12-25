import type { BaseSite } from "../lib/site.ts";

/** Demo pages stay readable here on purpose: search engines must open a page to see its "noindex" rule. */
export function robotsFile(site: BaseSite | undefined): Response {
  const map = site && !site.demo && site.domain ? `\nSitemap: https://${site.domain}/sitemap.xml` : "";
  return new Response(`User-agent: *\nAllow: /${map}\n`, { headers: { "Content-Type": "text/plain" } });
}

/** Only real client sites have a sitemap. */
export function sitemapFile(site: BaseSite | undefined, paths: string[]): Response {
  if (!site || site.demo || !site.domain) return new Response("Not found", { status: 404 });
  const urls = paths.map((p) => `<url><loc>https://${site.domain}${p}</loc></url>`).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, { headers: { "Content-Type": "application/xml" } });
}
