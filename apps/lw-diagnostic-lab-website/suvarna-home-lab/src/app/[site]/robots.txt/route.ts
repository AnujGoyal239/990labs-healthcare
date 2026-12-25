import { siteFrom } from "@/server/request";

/** Demo pages stay readable here on purpose: search engines must open a page to see its "noindex" rule. */
export async function GET(_req: Request, { params }: { params: Promise<{ site: string }> }) {
  const site = await siteFrom(params);
  const map = site && !site.demo && site.domain ? `\nSitemap: https://${site.domain}/sitemap.xml` : "";
  return new Response(`User-agent: *\nAllow: /${map}\n`, { headers: { "Content-Type": "text/plain" } });
}
