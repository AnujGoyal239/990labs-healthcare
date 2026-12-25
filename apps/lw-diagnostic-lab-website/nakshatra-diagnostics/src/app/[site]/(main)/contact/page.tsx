import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteById } from "../../../../../sites";
import { ContactLink } from "@/components/site/contact";
import { PageIntro } from "@990labs/core/site/page-intro";
import { HomeArt, LabArt } from "@/components/site/place-art";
import { PinCheck } from "@/components/site/pin-check";
import { buttonVariants } from "@990labs/core/ui/button";
import { groupHours } from "@990labs/core/lib/hours";

export const metadata: Metadata = { title: "Contact and hours" };

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  return (
    <div className="wrap pt-7 pb-14 md:pt-12">
      <PageIntro title={`Contact ${site.name}`}>Call or message us about a test, a booking or a report.</PageIntro>
      <div className="flex flex-wrap gap-3">
        <ContactLink kind="call" className={buttonVariants()}>Call the lab</ContactLink>
        <ContactLink kind="whatsapp" className={buttonVariants({ variant: "outline" })}>Message on WhatsApp</ContactLink>
      </div>
      {site.email && <p className="mt-4"><a className="font-medium text-brand-text underline underline-offset-4" href={`mailto:${site.email}`}>{site.email}</a></p>}
      <div className="mt-10 grid gap-x-16 gap-y-10 md:grid-cols-2">
        <section>
          <LabArt className="mb-5 w-full max-w-64" />
          <h2 className="text-2xl font-bold">Visit us</h2>
          <address className="mt-2 text-lg not-italic">{site.address.map((l) => <span key={l} className="block">{l}</span>)}</address>
          {site.mapUrl
            ? <a href={site.mapUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", className: "mt-4" })}>Open in Google Maps</a>
            : <p className="mt-2 text-base text-muted-foreground">The map link will open here once the lab gives its address.</p>}
          <h2 className="mt-8 text-2xl font-bold">Lab hours</h2>
          <dl className="mt-2 border-t">{groupHours(site.hours).map((g) => <div key={g.days} className="flex justify-between gap-4 border-b py-2.5"><dt>{g.days}</dt><dd className="num font-bold">{g.time}</dd></div>)}</dl>
        </section>
        <section>
          <HomeArt className="mb-5 w-full max-w-64" />
          <h2 className="text-2xl font-bold">Home collection</h2>
          <ul className="mt-2 mb-5 border-t">{site.areas.map((a) => <li key={a.pin} className="flex justify-between border-b py-2.5"><span>{a.name}</span><span className="num">{a.pin}</span></li>)}</ul>
          <PinCheck />
        </section>
      </div>
      {site.social.length > 0 && <ul className="mt-8 flex flex-wrap gap-4">{site.social.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">{s.label}</a></li>)}</ul>}
    </div>
  );
}
