import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageIntro } from "@990labs/core/site/page-intro";
import { siteById } from "../../../../../sites";
import { DentistFull } from "@/components/site/dentist-card";

export const metadata: Metadata = { title: "Dentists" };

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  return (
    <div className="wrap pt-7 pb-14 md:pt-12">
      <PageIntro title="The dentists">{site.demo ? "These two people are made up for the demo. A real clinic's dentists, with details they have confirmed, go here." : `The people who look after you at ${site.name}.`}</PageIntro>
      <div className="flex flex-col gap-5">{site.dentists.map((d, i) => <DentistFull key={d.id} d={d} n={i} demo={site.demo} />)}</div>
    </div>
  );
}
