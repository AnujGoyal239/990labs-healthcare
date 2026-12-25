import { NextResponse, type NextRequest } from "next/server";
import { brand } from "../sites/index.ts";

/** Adds this lab's id to the internal path. It never appears in the visible URL. */
export function proxy(req: NextRequest) {
  const url = req.nextUrl.clone();
  url.pathname = `/${brand.id}${url.pathname === "/" ? "" : url.pathname}`;
  const res = NextResponse.rewrite(url);
  if (brand.demo) res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = { matcher: ["/((?!_next/|favicon.ico|images/).*)"] };
