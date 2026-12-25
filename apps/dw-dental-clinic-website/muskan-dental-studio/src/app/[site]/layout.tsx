import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { buildTheme, themeVars } from "@990labs/core/lib/theme";
import { siteById, sites } from "../../../sites";
import { SiteProvider } from "@/components/site/provider";
import { fonts } from "@/lib/fonts";
import { accents } from "@/lib/look";
import { viewOf } from "@/lib/site-view";
import "../globals.css";

type Props = { params: Promise<{ site: string }> };
export const generateStaticParams = () => sites.map((s) => ({ site: s.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = siteById((await params).site);
  if (!s) return {};
  return {
    title: { default: `${s.name}: dental clinic in ${s.city}`, template: `%s | ${s.name}, ${s.city}` },
    description: `See dental treatments, meet the dentists and ask for an appointment at ${s.name} in ${s.city}.`,
    ...(s.demo && { robots: { index: false, follow: false } }),
  };
}

export async function generateViewport({ params }: Props): Promise<Viewport> {
  return { themeColor: siteById((await params).site)?.colours.brand };
}

export default async function Layout({ children, params }: Props & { children: React.ReactNode }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  const font = fonts[site.font];
  const theme = buildTheme(site.colours);
  const a = accents(site.colours, theme);
  return (
    <html lang="en-IN" className={font.className} style={{ ...themeVars(theme), "--gum": a.gum, "--mint": a.mint, "--deep": a.deep, "--on-deep": a.onDeep, ...font.vars } as React.CSSProperties}>
      <body className="min-h-dvh antialiased">
        <a href="#main" className="sr-only z-50 rounded-md bg-foreground px-4 py-3 text-background focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to main content</a>
        <SiteProvider view={viewOf(site)}>{children}</SiteProvider>
      </body>
    </html>
  );
}
