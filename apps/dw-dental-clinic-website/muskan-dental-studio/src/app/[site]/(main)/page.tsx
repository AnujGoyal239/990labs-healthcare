import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { groupHours } from "@990labs/core/lib/hours";
import { buttonVariants } from "@990labs/core/ui/button";
import { siteById } from "../../../../sites";
import type { TreatmentId } from "../../../../sites/treatments";
import { CloseUpHero } from "@/components/site/close-up-hero";
import { DentistShort } from "@/components/site/dentist-card";
import { SmileHero } from "@/components/site/hero";
import { RoomScene } from "@/components/site/scenes";
import { TreatmentRow } from "@/components/site/treatment-row";

const main: TreatmentId[] = ["cleaning", "root-canal", "implant", "braces", "whitening", "children"];

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const data = !site.demo && site.domain && {
    "@context": "https://schema.org", "@type": "Dentist", name: site.name, url: `https://${site.domain}`, telephone: site.phone ? `+91${site.phone}` : undefined, address: site.address.join(", "),
    openingHoursSpecification: site.hours.flatMap((h, i) => (h ? [{ "@type": "OpeningHoursSpecification", dayOfWeek: days[i], opens: h.open, closes: h.close }] : [])),
  };
  const room = site.photos.room;
  const treatments = (
    <section key="treatments" className="bg-tint py-10 md:py-16"><div className="wrap">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><h2 className="heading">Treatments people ask about</h2><Link href="/treatments" className={buttonVariants({ variant: "link" })}>See all treatments</Link></div>
        <ul className="grid gap-3 md:grid-cols-2">{main.map((id) => <TreatmentRow key={id} id={id} site={site} />)}</ul>
        <p className="mt-4 text-base text-muted-foreground">Starting prices are a guide. The final cost depends on the examination.</p>
      </div></section>
  );
  const visit = (
    <section key="visit" className="py-10 md:py-16"><div className="wrap grid items-center gap-6 md:grid-cols-[1fr_1.15fr] md:gap-14">
        <div className="md:order-2">{room ? <Image src={room.src} alt={room.alt} width={room.width} height={room.height} className="aspect-[4/3] w-full rounded-3xl object-cover" /> : <RoomScene className="aspect-[4/3] w-full rounded-3xl" />}</div>
        <div>
          <h2 className="heading">What happens when you visit</h2>
          <ol className="mt-5 flex flex-col gap-4">{[
            ["You talk first.", "Tell the dentist what you have noticed and what worries you."],
            ["The dentist looks.", "You can raise your hand at any time to pause."],
            ["You hear the choices.", "You get the cost and the time needed before you decide."],
          ].map(([a, b], i) => <li key={a} className="flex gap-4"><span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-mint font-display text-lg font-bold">{i + 1}</span><p><strong className="block text-lg leading-snug">{a}</strong>{b}</p></li>)}</ol>
          <Link href="/clinic" className={buttonVariants({ variant: "outline", className: "mt-6" })}>See the clinic</Link>
        </div>
      </div></section>
  );
  const dentists = (
    <section key="dentists" className="bg-mint py-10 md:py-16"><div className="wrap">
        <h2 className="heading mb-5">Meet the dentists</h2>
        <div className="grid gap-3 lg:grid-cols-2">{site.dentists.map((d, i) => <DentistShort key={d.id} d={d} n={i} demo={site.demo} />)}</div>
      </div></section>
  );
  return (
    <>
      {data && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />}
      {site.home === "smile" ? <SmileHero title={site.tagline} /> : <CloseUpHero title={site.tagline} />}
      {site.home === "smile" ? [treatments, visit, dentists] : [dentists, visit, treatments]}

      <section className="py-10 md:py-16"><div className="wrap grid gap-8 md:grid-cols-2 md:gap-14">
        <div><h2 className="heading">When we are open</h2><dl className="mt-4 border-t">{groupHours(site.hours).map((g) => <div key={g.days} className="flex justify-between gap-4 border-b py-3"><dt>{g.days}</dt><dd className="num font-bold">{g.time}</dd></div>)}</dl></div>
        <div><h2 className="heading">Where to find us</h2><address className="mt-4 text-lg not-italic">{site.address.map((l) => <span key={l} className="block">{l}</span>)}</address><p className="mt-3">{site.parking}</p>
          {site.mapUrl ? <a href={site.mapUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", className: "mt-4" })}>Open in Google Maps</a> : <p className="mt-3 text-base text-muted-foreground">The map opens here once the clinic gives its address.</p>}</div>
      </div></section>
    </>
  );
}
