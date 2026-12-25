import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { siteById } from "../../../../../sites";
import { PageIntro } from "@990labs/core/site/page-intro";
import { buttonVariants } from "@990labs/core/ui/button";

export const metadata: Metadata = { title: "About the lab" };

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  const photo = site.photos.about;
  return (
    <div className="wrap pt-7 pb-14 md:pt-12">
      <PageIntro title={`About ${site.name}`} />
      <div className="grid gap-x-16 gap-y-10 md:grid-cols-[1.4fr_1fr]">
        <div className="flex max-w-prose flex-col gap-4 text-lg">
          {photo && <Image src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} className="rounded-lg" />}
          {site.about.story.map((p) => <p key={p}>{p}</p>)}
          <Link href="/book" className={buttonVariants({ className: "self-start" })}>Book a test</Link>
        </div>
        <div className="flex flex-col gap-8">
          <section><h2 className="text-xl font-bold">Our team</h2><ul className="mt-2 border-t">{site.about.team.map((p) => <li key={p.name} className="border-b py-3"><strong className="block">{p.name}</strong><span className="text-muted-foreground">{p.role}</span></li>)}</ul></section>
          <section><h2 className="text-xl font-bold">Registration</h2><p className="mt-2">{site.about.registration}</p></section>
        </div>
      </div>
    </div>
  );
}
