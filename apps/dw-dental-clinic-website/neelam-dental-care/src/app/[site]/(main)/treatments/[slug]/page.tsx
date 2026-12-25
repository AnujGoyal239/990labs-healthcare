import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonVariants } from "@990labs/core/ui/button";
import { siteById, sites } from "../../../../../../sites";
import { groups, isTreatment, treatmentIds, treatments } from "../../../../../../sites/treatments";
import { HeadingEdge } from "@/components/site/smile";
import { ToothArt } from "@/components/site/tooth-art";
import { UrgentHelp } from "@/components/site/urgent";
import { PRICE_NOTE, bookPath, priceText } from "@/lib/site-view";

type Props = { params: Promise<{ site: string; slug: string }> };
export const generateStaticParams = () => sites.flatMap((s) => treatmentIds.map((slug) => ({ site: s.id, slug })));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return isTreatment(slug) ? { title: treatments[slug].name, description: `${treatments[slug].clinical}. ${treatments[slug].line}` } : {};
}

export default async function Page({ params }: Props) {
  const { site: siteId, slug } = await params;
  const site = siteById(siteId);
  if (!site || !isTreatment(slug)) notFound();
  const t = treatments[slug];
  const { minutes, price } = site.treatments[slug];
  const who = site.dentists.filter((d) => d.treats === "all" || d.treats.includes(slug));
  return (
    <article>
      <div className="bg-gum"><div className="wrap flex items-end justify-between gap-4 pt-6 md:pt-10">
        <div className="pb-5"><Link href="/treatments" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4">{groups[t.group].name}</Link><h1 className="title">{t.name}</h1><p className="mt-2 text-lg">{t.clinical}</p></div>
        <ToothArt id={slug} className="size-24 shrink-0 self-center md:size-44" />
      </div></div>
      <div aria-hidden><HeadingEdge home={site.home} look={t.group} still className="h-24 md:h-36" /></div>
      <div className="wrap grid gap-x-16 gap-y-8 pt-8 pb-14 md:grid-cols-[1.5fr_1fr] md:pt-12">
        <aside aria-label="Price and booking" className="h-fit rounded-2xl bg-mint p-4 md:sticky md:top-6 md:order-2 md:p-6">
          {price && <><p className="num text-2xl leading-tight font-bold">{priceText(price)}</p><p className="mt-1.5 text-base">{price.kind === "from" ? PRICE_NOTE : "The dentist examines you first, then gives you a written cost."}</p></>}
          <p className={price ? "mt-3" : ""}>Allow about {minutes} minutes for the appointment.</p>
          {who.length > 0 && <p className="mt-1">With {who.map((d) => d.name).join(" or ")}.</p>}
          <Link href={bookPath({ treatment: slug })} className={buttonVariants({ className: "mt-4 w-full" })}>Book this treatment</Link>
        </aside>
        <div className="flex max-w-2xl flex-col gap-8">
          {t.group === "pain" && <UrgentHelp urgent={site.urgent} phone={site.phone} />}
          <section><h2 className="text-2xl font-bold">What it is</h2><p className="mt-2 text-lg">{t.what}</p></section>
          <section><h2 className="text-2xl font-bold">When it may be considered</h2><ul className="mt-2 list-disc pl-5 marker:text-brand-text">{t.when.map((w) => <li key={w} className="py-1">{w}</li>)}</ul></section>
          <section><h2 className="text-2xl font-bold">What happens at the visit</h2><ol className="mt-3 flex flex-col gap-3">{t.visit.map((v, i) => <li key={v} className="flex gap-3"><span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gum font-display font-bold">{i + 1}</span><span className="pt-1">{v}</span></li>)}</ol></section>
          <section><h2 className="text-2xl font-bold">Common questions</h2><div className="mt-2 border-t">{t.questions.map(([q, a]) => <details key={q} className="group border-b"><summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-2 text-lg font-bold [&::-webkit-details-marker]:hidden">{q}<ChevronDown aria-hidden className="size-5 shrink-0 transition-transform duration-200 group-open:rotate-180" /></summary><p className="pb-4">{a}</p></details>)}</div></section>
          <p className="text-base text-muted-foreground">This is general information, not a diagnosis. The dentist will advise you after an examination.</p>
        </div>
      </div>
    </article>
  );
}
