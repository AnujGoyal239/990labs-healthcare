import { notFound } from "next/navigation";
import { siteById } from "../../../../sites";
import { BottomBar } from "@/components/site/bottom-bar";
import { DemoLabel } from "@990labs/core/site/brand";
import { Footer, Header } from "@/components/site/chrome";

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  return (
    <>
      <DemoLabel site={site} />
      <Header site={site} />
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <Footer site={site} />
      <BottomBar />
    </>
  );
}
