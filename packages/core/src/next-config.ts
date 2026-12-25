import path from "node:path";
import type { NextConfig } from "next";

/** Settings and security headers that every website needs. `root` is the repository's main folder. */
export function baseConfig(root: string): NextConfig {
  const priv = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "private, no-store" }];
  return {
    outputFileTracingRoot: path.resolve(root),
    turbopack: { root: path.resolve(root) },
    transpilePackages: ["@990labs/core"],
    serverExternalPackages: ["@electric-sql/pglite"],
    outputFileTracingIncludes: { "/**": ["./drizzle/**/*"] },
    images: { formats: ["image/avif", "image/webp"] },
    poweredByHeader: false,
    allowedDevOrigins: ["*.localhost", "192.168.*.*", "10.*.*.*"],
    headers: async () => [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      { source: "/booking/:path*", headers: priv },
      { source: "/admin/:path*", headers: priv },
      { source: "/api/:path*", headers: priv },
    ],
  };
}
