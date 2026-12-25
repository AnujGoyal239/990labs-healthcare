import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Policy } from "@990labs/core/site/policy";
import { siteById } from "../../../../../sites";

export const metadata: Metadata = { title: "Privacy" };

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const site = siteById((await params).site);
  if (!site) notFound();
  return (
    <Policy site={site} owner="clinic" title="How we use your details" parts={[
      ["What we ask for", ["To arrange an appointment we ask for the patient's name and mobile number, the reason for the visit, and the time. We also ask if the patient is new and if they are under 18.", "You can add a short note. Please do not write medical details there. Tell the dentist in person."]],
      ["Children", ["For a patient under 18, a parent or guardian gives their name and agrees on the child's behalf."]],
      ["Why we need it", [`${site.name} uses these details only to arrange the appointment you asked for and to contact you about it. We ask for your consent before you send the request.`]],
      ["Who can see it", ["Clinic staff who sign in can see it. Anyone who has your private link can see the patient's name, the reason, the time and the status, so share it with care."]],
      ["What stays on your phone", ["Nothing you type is kept on your phone after you leave the page. This website has no advertising or tracking."]],
      ["Your choices", ["You can ask the clinic to correct or delete your details, or withdraw your consent. The clinic will add how long it keeps details, and who to contact with a complaint, before this page is used."]],
    ]} />
  );
}
