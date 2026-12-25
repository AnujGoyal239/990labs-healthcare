import { notFound } from "next/navigation";
import { siteById } from "../../../../sites";
import type { HeroLayout, SiteConfig } from "../../../../sites/types";
import { PricesHero, RackHero, SlotsHero } from "@/components/site/heroes";
import { PinCheck } from "@/components/site/pin-check";
import { CategoryTiles } from "@/components/site/category-tiles";
import { Journey } from "@/components/site/journey";
import { PackagePanels } from "@/components/site/package-panels";
import { HomeArt, LabArt } from "@/components/site/place-art";
import { buttonVariants } from "@990labs/core/ui/button";
import { groupHours } from "@990labs/core/lib/hours";
import { rupees } from "@990labs/core/lib/money";
import { viewOf } from "@/lib/site-view";
import { formatClock } from "@990labs/core/lib/time";

const heroes: Record<HeroLayout, typeof RackHero> = { rack: RackHero, prices: PricesHero, slots: SlotsHero };

const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Helps search engines show the lab's address, phone and hours. */
const localBusiness = (s: SiteConfig) => ({
  "@context": "https://schema.org", "@type": ["DiagnosticLab", "LocalBusiness"], name: s.name, ...(s.domain && { url: `https://${s.domain}` }),
  ...(s.phone && { telephone: `+91${s.phone}` }), address: { "@type": "PostalAddress", streetAddress: s.address.join(", "), addressLocality: s.city, addressCountry: "IN" },
  areaServed: s.areas.map((a) => a.name),
  openingHoursSpecification: s.hours.flatMap((h, i) => (h ? [{ "@type": "OpeningHoursSpecification", dayOfWeek: dayNames[i], opens: h.open, closes: h.close }] : [])),
});

export default async function Home({ params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  const view = viewOf(site);
  const Hero = heroes[site.hero];
  const steps = [
    { title: "We take your sample", text: `At your home for ${rupees(view.fee)}, from ${formatClock(site.slots.home.starts[0]!)}, or at the lab. You pay then.`, photo: site.photos.collection },
    { title: "Each tube gets a label", text: "The cap colour shows which tests the tube is for.", photo: site.photos.sorting },
    { title: "The lab does your tests", text: "Your private link shows that the sample is with the lab.", photo: site.photos.checking },
    { title: "Your report is ready", text: "Check the link at any time to see when it is done.", photo: null },
  ];
  return (
    <>
      {!site.demo && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusiness(site)).replace(/</g, "\\u003c") }} />}
      <Hero tagline={site.tagline} photo={site.photos.hero} />
      <CategoryTiles view={view} />

      <section className="bg-surface py-12 md:py-20">
        <div className="wrap">
          <h2 className="heading">Packages</h2>
          <p className="mt-2 mb-6 text-lg">Common tests together, at a lower price.</p>
          <PackagePanels />
        </div>
      </section>

      <section className="wrap py-12 md:py-20">
        <h2 className="heading mb-6">Where your sample goes</h2>
        <Journey steps={steps} />
      </section>

      <section className="bg-tint">
        <div className="grid md:grid-cols-2">
          <div className="flex min-h-64 items-end justify-center bg-tint-strong px-6 pt-10 md:min-h-[28rem]"><HomeArt className="-mb-1.5 w-full max-w-lg" /></div>
          <div className="flex max-w-xl flex-col justify-center px-4 py-10 md:px-12 md:py-16">
            <h2 className="heading">Do we come to your area?</h2>
            <p className="mt-2 mb-5 text-lg leading-snug">Home collection in {site.city} covers {new Intl.ListFormat("en-IN").format(site.areas.map((a) => a.name))}.</p>
            <PinCheck />
          </div>
        </div>
      </section>

      <section className="bg-surface py-12 md:py-20">
        <div className="wrap grid items-center gap-x-16 gap-y-8 md:grid-cols-2">
          <div>
            <h2 className="heading">Visit {site.name}</h2>
            <address className="mt-2 not-italic">{site.address.map((l) => <span key={l} className="block">{l}</span>)}</address>
            {site.mapUrl
              ? <a href={site.mapUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", className: "mt-4" })}>Open in Google Maps</a>
              : <p className="mt-2 text-base text-muted-foreground">The map link will open here once the lab gives its address.</p>}
            <dl className="mt-5 border-t border-foreground/25">
              {groupHours(site.hours).map((g) => <div key={g.days} className="flex justify-between gap-4 border-b border-foreground/25 py-2.5"><dt>{g.days}</dt><dd className="num font-bold">{g.time}</dd></div>)}
            </dl>
          </div>
          <LabArt className="mx-auto w-full max-w-sm max-md:order-first max-md:max-w-60" />
        </div>
      </section>
    </>
  );
}
