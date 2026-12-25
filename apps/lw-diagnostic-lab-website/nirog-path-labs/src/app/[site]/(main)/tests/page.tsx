import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteById } from "../../../../../sites";
import { PageIntro } from "@990labs/core/site/page-intro";
import { TestFinder } from "@/components/site/test-list";

export const metadata: Metadata = { title: "Tests and prices", description: "Search every test by name, see the price and when the report is ready." };

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  return (
    <div className="wrap max-w-4xl pt-7 pb-14 md:pt-12">
      <PageIntro title={`Tests at ${site.name}`}>Tap a test name to see how to prepare. Add the ones you need, then book them together.</PageIntro>
      <TestFinder all linked />
    </div>
  );
}
