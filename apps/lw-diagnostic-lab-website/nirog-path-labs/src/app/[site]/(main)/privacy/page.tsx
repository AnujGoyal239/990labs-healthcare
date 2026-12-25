import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteById } from "../../../../../sites";
import { Policy } from "@990labs/core/site/policy";

export const metadata: Metadata = { title: "Privacy" };

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  return (
    <Policy site={site} owner="lab" title="How we use your details" parts={[
      ["What we ask for", ["To arrange a booking we ask for the patient's name, age and mobile number, the tests, and the time. For home collection we also ask for the address and PIN code."]],
      ["Why we need it", [`${site.name} uses these details only to arrange the booking you asked for, collect the sample and contact you about it. We ask for your consent before you confirm.`]],
      ["Who can see it", ["Staff who sign in to the lab's booking system can see it. Anyone who has your private booking link can see the patient's tests, time and status, so share it with care."]],
      ["What stays on your phone", ["The tests you choose stay in this browser tab until you close it. This website has no advertising or tracking."]],
      ["Your choices", ["You can ask the lab to correct or delete your details, or withdraw your consent. The lab will add how long it keeps details, and who to contact with a complaint, before this page is used."]],
    ]} />
  );
}
