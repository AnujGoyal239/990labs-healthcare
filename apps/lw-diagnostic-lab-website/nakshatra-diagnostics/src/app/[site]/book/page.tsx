import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteById } from "../../../../sites";
import { BookingFlow } from "@/components/book/flow";
import { DemoLabel } from "@990labs/core/site/brand";
import { Header } from "@/components/site/chrome";

export async function generateMetadata({ params }: { params: Promise<{ site: string }> }): Promise<Metadata> {
  const s = siteById((await params).site);
  return { title: "Book a test", description: `Book home collection or a lab visit with ${s?.name}.` };
}

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  return (
    <>
      <DemoLabel site={site} />
      <Header site={site} booking />
      <main id="main" tabIndex={-1} className="outline-none"><BookingFlow /></main>
    </>
  );
}
