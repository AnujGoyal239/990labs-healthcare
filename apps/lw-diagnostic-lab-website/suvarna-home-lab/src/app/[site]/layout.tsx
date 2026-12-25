import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { siteById, sites } from "../../../sites";
import { SiteProvider } from "@/components/site/provider";
import { fonts } from "@/lib/fonts";
import { viewOf } from "@/lib/site-view";
import { buildTheme, themeVars } from "@990labs/core/lib/theme";
import "../globals.css";

type Props = { params: Promise<{ site: string }> };
export const generateStaticParams = () => sites.map((s) => ({ site: s.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = siteById((await params).site);
  if (!s) return {};
  return {
    title: { default: `${s.name}: blood tests in ${s.city}`, template: `%s | ${s.name}, ${s.city}` },
    description: `See test prices and book home collection or a lab visit with ${s.name} in ${s.city}.`,
    ...(s.demo && { robots: { index: false, follow: false } }),
  };
}

export async function generateViewport({ params }: Props): Promise<Viewport> {
  const s = siteById((await params).site);
  return { themeColor: s?.colours.brand };
}

export default async function Layout({ children, params }: Props & { children: React.ReactNode }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  const font = fonts[site.font];
  return (
    <html lang="en-IN" className={font.className} style={{ ...themeVars(buildTheme(site.colours)), ...font.vars } as React.CSSProperties}>
      <body className="min-h-dvh antialiased">
        <a href="#main" className="sr-only z-50 rounded-md bg-foreground px-4 py-3 text-background focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to main content</a>
        <SiteProvider view={viewOf(site)}>{children}</SiteProvider>
      </body>
    </html>
  );
}
