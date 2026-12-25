import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DemoLabel } from "@990labs/core/site/brand";
import { siteById } from "../../../../sites";
import { isTreatment } from "../../../../sites/treatments";
import { BookingFlow } from "@/components/book/flow";
import { Header } from "@/components/site/chrome";

export const metadata: Metadata = { title: "Book a visit" };

type Query = { treatment?: string | string[]; dentist?: string | string[]; urgent?: string };
export default async function Page({ params, searchParams }: { params: Promise<{ site: string }>; searchParams: Promise<Query> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  const q = await searchParams;
  const dentist = site.dentists.find((d) => d.id === q.dentist)?.id;
  return <><DemoLabel site={site} /><Header site={site} booking /><main id="main" tabIndex={-1} className="outline-none"><BookingFlow start={{ reason: q.urgent === "1" ? "urgent" : isTreatment(q.treatment) ? q.treatment : null, dentist: dentist ?? null }} /></main></>;
}
