import { siteProxy } from "@990labs/core/proxy";
import { brand } from "../sites/index.ts";

export const proxy = siteProxy(brand);

export const config = { matcher: ["/((?!_next/|favicon.ico|images/).*)"] };
