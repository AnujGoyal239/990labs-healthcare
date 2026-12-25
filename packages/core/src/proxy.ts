import { NextResponse, type NextRequest } from "next/server";
import type { BaseSite } from "./lib/site.ts";

/** Adds the business's id to the internal path. It never appears in the visible URL. */
export const siteProxy = (brand: BaseSite) => (req: NextRequest) => {
  const url = req.nextUrl.clone();
  url.pathname = `/${brand.id}${url.pathname === "/" ? "" : url.pathname}`;
  const res = NextResponse.rewrite(url);
  if (brand.demo) res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
};
