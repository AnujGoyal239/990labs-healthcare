import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { siteById } from "../../../../../../sites";
import { catalogue, categories, testIds, tubes, type TestId } from "../../../../../../sites/catalogue";
import { BookItem } from "@/components/site/book-item";
import { CategoryArt, categoryColour } from "@/components/site/category-art";
import { TubeMark } from "@/components/site/tube";
import { rupees } from "@990labs/core/lib/money";
import { viewOf } from "@/lib/site-view";

type Props = { params: Promise<{ site: string; slug: string }> };
export const generateStaticParams = () => testIds.map((slug) => ({ slug }));
const find = (slug: string) => (Object.hasOwn(catalogue, slug) ? catalogue[slug as TestId] : null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { site, slug } = await params;
  const s = siteById(site);
  const t = find(slug);
  if (!s || !t) return {};
  return { title: `${t.name}, ${rupees(s.prices[slug as TestId] * 100)}`, description: `${t.about} Price, preparation and report time at ${s.name} in ${s.city}.` };
}

export default async function Page({ params }: Props) {
  const { site: siteId, slug } = await params;
  const site = siteById(siteId);
  const t = find(slug);
  if (!site || !t) notFound();
  const price = site.prices[slug as TestId] * 100;
  const packs = viewOf(site).packages.filter((p) => p.tests.includes(slug));
  const facts = [
    ["Sample", t.sample],
    ["Collected in", <span key="t" className="inline-flex items-center gap-2"><TubeMark id={t.tube} /><span aria-hidden>{tubes[t.tube].name}</span></span>],
    ["Report", t.reportTime],
    ["Where", t.homeAllowed ? `At home in ${site.city}, or at the lab` : "At the lab only"],
  ] as const;
  return (
    <div className="wrap pt-4 pb-14 md:pt-8">
      <Link href="/tests" className="inline-flex min-h-11 items-center font-medium text-brand-text underline underline-offset-4">All tests</Link>
      <div className="mt-2 grid gap-x-16 gap-y-8 md:grid-cols-[1.5fr_1fr]">
        <div>
          <div className="flex items-center justify-between gap-4 rounded-xl p-5 text-[#1c1c1c] md:p-8" style={{ background: categoryColour[t.category].bg }}>
            <div><h1 className="heading md:text-5xl">{t.name}</h1><p className="mt-3 text-lg leading-snug">{t.about}</p></div>
            <CategoryArt id={t.category} className="size-24 shrink-0 md:size-40" />
          </div>
          <div className="mt-5 rounded-lg border bg-surface p-4 md:hidden"><BookItem type="test" id={slug} price={price} /></div>

          <section className="mt-7 rounded-lg bg-tint p-4 md:p-6">
            <h2 className="text-xl font-bold">How to prepare</h2>
            <p className="mt-1.5">{t.preparation}</p>
          </section>

          <dl className="mt-7 border-t">
            {facts.map(([k, v]) => <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-3 border-b py-3"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>)}
          </dl>

          <section className="mt-8">
            <h2 className="text-xl font-bold">What it measures</h2>
            <ul className="mt-2 list-disc pl-5 sm:columns-2">{t.includes.map((x) => <li key={x} className="py-0.5">{x}</li>)}</ul>
          </section>

          {packs.length > 0 && (
            <section className="mt-8">
              <h2 className="text-xl font-bold">Packages with this test</h2>
              <ul className="mt-2 border-t">{packs.map((p) => <li key={p.id} className="border-b"><Link href="/packages" className="flex min-h-12 items-center justify-between gap-3 hover:bg-tint"><span className="font-medium underline underline-offset-4">{p.name}</span><span className="num font-bold">{rupees(p.price)}</span></Link></li>)}</ul>
            </section>
          )}
          <p className="mt-8 text-base text-muted-foreground">{categories[t.category]} test. This page gives general information, not medical advice. Ask your doctor what a result means for you.</p>
        </div>
        <aside className="max-md:hidden"><div className="sticky top-6 rounded-lg border bg-surface p-6"><BookItem type="test" id={slug} price={price} /></div></aside>
      </div>
    </div>
  );
}
