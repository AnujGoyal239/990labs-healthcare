import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { groupHours } from "@990labs/core/lib/hours";
import { PageIntro } from "@990labs/core/site/page-intro";
import { buttonVariants } from "@990labs/core/ui/button";
import { siteById } from "../../../../../sites";
import { ContactLink } from "@/components/site/contact";
import { ReceptionScene } from "@/components/site/scenes";
import { UrgentHelp } from "@/components/site/urgent";

export const metadata: Metadata = { title: "Contact and hours" };

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  return (
    <div className="wrap pt-7 pb-14 md:pt-12">
      <PageIntro title={`Contact ${site.name}`}>Call or message about an appointment, a price or anything that worries you.</PageIntro>
      <div className="flex flex-wrap gap-3"><ContactLink kind="call" className={buttonVariants()}>Call the clinic</ContactLink><ContactLink kind="whatsapp" className={buttonVariants({ variant: "outline" })}>Message on WhatsApp</ContactLink></div>
      {site.email && <p className="mt-4"><a className="font-medium text-brand-text underline underline-offset-4" href={`mailto:${site.email}`}>{site.email}</a></p>}
      <div className="mt-9 grid gap-x-14 gap-y-9 md:grid-cols-2">
        <section><ReceptionScene className="mb-5 aspect-[3/2] w-full rounded-3xl" /><h2 className="text-2xl font-bold">Visit us</h2><address className="mt-2 text-lg not-italic">{site.address.map((l) => <span key={l} className="block">{l}</span>)}</address>
          {site.mapUrl ? <a href={site.mapUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", className: "mt-4" })}>Open in Google Maps</a> : <p className="mt-2 text-base text-muted-foreground">The map opens here once the clinic gives its address.</p>}
          <h2 className="mt-6 text-2xl font-bold">Parking</h2><p className="mt-2">{site.parking}</p></section>
        <section><h2 className="text-2xl font-bold">Clinic hours</h2><dl className="mt-2 border-t">{groupHours(site.hours).map((g) => <div key={g.days} className="flex justify-between gap-4 border-b py-3"><dt>{g.days}</dt><dd className="num font-bold">{g.time}</dd></div>)}</dl>
          <h2 className="mt-8 mb-3 text-2xl font-bold">If it is urgent</h2><UrgentHelp urgent={site.urgent} phone={site.phone} /></section>
      </div>
      {site.social.length > 0 && <ul className="mt-8 flex flex-wrap gap-4">{site.social.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">{s.label}</a></li>)}</ul>}
    </div>
  );
}
