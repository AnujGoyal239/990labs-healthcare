import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteById } from "../../../../../sites";
import { PageIntro } from "@990labs/core/site/page-intro";
import { PackagePanels } from "@/components/site/package-panels";

export const metadata: Metadata = { title: "Packages", description: "Common tests together at a lower price. See what each package includes." };

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  return (
    <div className="wrap pt-7 pb-14 md:pt-12">
      <PageIntro title="Packages">Several tests in one visit, for less than booking each one alone. Ask your doctor which tests you need.</PageIntro>
      <PackagePanels detail />
    </div>
  );
}
