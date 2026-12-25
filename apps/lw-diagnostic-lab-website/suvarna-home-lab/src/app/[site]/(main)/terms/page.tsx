import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteById } from "../../../../../sites";
import { Policy } from "@990labs/core/site/policy";

export const metadata: Metadata = { title: "Terms" };

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  return (
    <Policy site={site} owner="lab" title="Terms for booking" parts={[
      ["Your booking", [`A booking asks ${site.name} to keep a time for you. The lab checks it and then confirms it. Your booking link always shows the current status.`]],
      ["Prices and payment", ["You see the full price before you confirm. The price does not change after you book. Pay at collection or at the lab."]],
      ["Changing or cancelling", ["Contact the lab as early as you can to change or cancel a booking."]],
      ["Medical advice", ["This website gives general information about tests. It does not give medical advice or explain your results. Speak to your doctor about your health. In an emergency, go to the nearest hospital."]],
    ]} />
  );
}
