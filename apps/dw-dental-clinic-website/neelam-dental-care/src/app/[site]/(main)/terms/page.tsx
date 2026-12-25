import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Policy } from "@990labs/core/site/policy";
import { siteById } from "../../../../../sites";

export const metadata: Metadata = { title: "Terms" };

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  return (
    <Policy site={site} owner="clinic" title="Terms for appointments" parts={[
      ["Your request", [`You ask ${site.name} for a time, and the clinic holds it for you. It is an appointment only after the clinic confirms it. Your private link always shows the current status.`]],
      ["Prices", ["Prices marked \"Starting from\" are a guide. The dentist tells you the final cost after an examination, before any treatment starts."]],
      ["Changing or cancelling", ["Contact the clinic as early as you can, so that someone else can use the time."]],
      ["Medical advice", ["This website gives general information. It does not diagnose or replace an examination. In an emergency, go to the nearest hospital or call 112."]],
    ]} />
  );
}
