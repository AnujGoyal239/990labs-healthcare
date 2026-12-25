import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cn } from "cn";
import type { Photo } from "@990labs/core/lib/site";
import { buttonVariants } from "@990labs/core/ui/button";
import { siteById } from "../../../../../sites";
import { HygieneScene, ReceptionScene, RoomScene } from "@/components/site/scenes";

export const metadata: Metadata = { title: "The clinic" };
const cover = "w-full rounded-3xl object-cover";

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  const show = (p: Photo | null, Art: React.ComponentType<{ className?: string }>, shape: string) => p ? <Image src={p.src} alt={p.alt} width={p.width} height={p.height} className={cn(cover, shape)} /> : <Art className={cn(cover, shape)} />;
  const list = (items: string[]) => <ul className="mt-3 border-t">{items.map((x) => <li key={x} className="border-b py-2.5">{x}</li>)}</ul>;
  return (
    <div className="wrap pt-7 pb-14 md:pt-12">
      <h1 className="heading md:text-5xl">Inside {site.name}</h1>
      <div className="mt-5">{show(site.photos.room, RoomScene, "aspect-[4/3] md:aspect-[21/9]")}</div>
      {site.demo && <p className="mt-2 text-base text-muted-foreground">These are drawings. The clinic&apos;s own photos go here.</p>}
      <div className="mt-7 max-w-2xl text-lg">{site.clinic.story.map((p) => <p key={p} className="mb-3">{p}</p>)}</div>
      <div className="mt-8 grid items-center gap-6 md:grid-cols-2 md:gap-14">{show(site.photos.reception, ReceptionScene, "aspect-[3/2]")}
        <div><section><h2 className="text-2xl font-bold">What is here</h2>{list(site.clinic.facilities)}</section></div></div>
      <div className="mt-10 grid items-center gap-6 md:grid-cols-2 md:gap-14"><div className="md:order-2">{show(site.photos.hygiene, HygieneScene, "aspect-[3/2]")}</div>
        <section><h2 className="text-2xl font-bold">How we keep things clean</h2>{list(site.clinic.hygiene)}{site.demo && <p className="mt-3 text-base text-muted-foreground">Each clinic supplies its own hygiene details. We do not write claims for it.</p>}</section></div>
      <section className="mt-10 rounded-3xl bg-mint p-5 md:p-8"><h2 className="text-2xl font-bold">Getting in and around</h2><ul className="mt-3 flex flex-col gap-2">{[...site.clinic.accessibility, site.parking].map((x) => <li key={x}>{x}</li>)}</ul><Link href="/contact" className={buttonVariants({ className: "mt-5" })}>See address and hours</Link></section>
    </div>
  );
}
