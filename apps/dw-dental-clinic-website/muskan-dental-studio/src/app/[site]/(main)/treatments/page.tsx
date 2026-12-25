import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cn } from "cn";
import { PageIntro } from "@990labs/core/site/page-intro";
import { siteById } from "../../../../../sites";
import { groupIds, groups, inGroup } from "../../../../../sites/treatments";
import { TreatmentRow } from "@/components/site/treatment-row";
import { UrgentHelp } from "@/components/site/urgent";

export const metadata: Metadata = { title: "Treatments" };
const back = ["bg-mint", "bg-tint", "bg-deep text-on-deep", "bg-gum", "bg-mint", "bg-tint-strong"];

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  return (
    <div className="wrap pt-7 pb-14 md:pt-12">
      <PageIntro title="Treatments">Choose what you need. Each page explains what happens, in plain words. Starting prices are a guide, because the final cost depends on the examination.</PageIntro>
      <div className="flex flex-col gap-4">{groupIds.map((g, i) => (
        <section key={g} aria-labelledby={g} className={cn("grid gap-4 rounded-3xl p-4 md:grid-cols-[1fr_1.6fr] md:gap-10 md:p-8", back[i])}>
          <div><h2 id={g} className="text-2xl leading-tight font-bold">{groups[g].name}</h2><p className="mt-1.5">{groups[g].line}</p></div>
          <div className="flex flex-col gap-3">{g === "pain" && <UrgentHelp urgent={site.urgent} phone={site.phone} />}<ul className="flex flex-col gap-3">{inGroup(g).map((id) => <TreatmentRow key={id} id={id} site={site} />)}</ul></div>
        </section>
      ))}</div>
    </div>
  );
}
