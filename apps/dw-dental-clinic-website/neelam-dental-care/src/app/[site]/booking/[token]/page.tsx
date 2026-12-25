import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatLongDay, formatTime } from "@990labs/core/lib/time";
import { DemoLabel } from "@990labs/core/site/brand";
import { CopyLink } from "@990labs/core/site/copy-link";
import { Progress } from "@990labs/core/site/progress";
import { buttonVariants } from "@990labs/core/ui/button";
import { siteById } from "../../../../../sites";
import { isTreatment, treatments } from "../../../../../sites/treatments";
import { CleanAddress } from "@/components/book/clean-address";
import { Footer, Header } from "@/components/site/chrome";
import { ContactLink } from "@/components/site/contact";
import { HeadingEdge } from "@/components/site/smile";
import { UrgentHelp } from "@/components/site/urgent";
import { getDb } from "@/db/client";
import type { Status } from "@/db/schema";
import { byToken } from "@/server/appointments";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your appointment", robots: { index: false, follow: false } };

export default async function Page({ params, searchParams }: { params: Promise<{ site: string; token: string }>; searchParams: Promise<{ new?: string }> }) {
  const { site: siteId, token } = await params;
  const site = siteById(siteId);
  if (!site || token.length > 100) notFound();
  const a = await byToken(await getDb(), site.id, token);
  if (!a) notFound();
  const open = a.status === "requested" || a.status === "confirmed";
  const when = <strong>{formatLongDay(a.start)}, {formatTime(a.start)}</strong>;
  const heading: Record<Status, string> = { requested: "Request received", confirmed: "Appointment confirmed", completed: "Visit completed", cancelled: "This appointment was cancelled", no_show: "You missed this appointment" };
  const text: Record<Status, React.ReactNode> = {
    requested: <>{site.name} is holding {when} for you. It is not confirmed yet. The clinic will check it and update this page.</>,
    confirmed: <>{site.name} expects you on {when}.</>,
    completed: <>Thank you for visiting {site.name}.</>,
    cancelled: <>The time is no longer held. Contact {site.name} if you did not expect this.</>,
    no_show: <>Contact {site.name} if you would like another time.</>,
  };
  const eventAt = (s: Status) => a.events.find((e) => e.type !== "moved" && e.value === s)?.at;
  const moved = a.events.filter((e) => e.type === "moved").at(-1);
  const flow: Status[] = a.status === "no_show" ? ["requested", "confirmed", "no_show"] : ["requested", "confirmed", "completed"];
  const names: Partial<Record<Status, [string, string]>> = { requested: ["Request received", "The clinic will check it and confirm."], confirmed: ["Confirmed by the clinic", "Please come 10 minutes early."], completed: ["Visit completed", "Follow the advice the dentist gave you."], no_show: ["Missed", "The clinic marked this visit as missed."] };
  return (
    <>
      <DemoLabel site={site} /><Header site={site} booking />
      <main id="main" tabIndex={-1} className="outline-none">
        {(await searchParams).new === "1" && <CleanAddress />}
        <div className="bg-gum"><div className="wrap pt-7 pb-4 md:pt-12"><h1 className="title">{heading[a.status]}</h1><p className="mt-3 max-w-2xl text-lg leading-snug">{text[a.status]}</p></div></div>
        <HeadingEdge home={site.home} look={a.status === "cancelled" || !isTreatment(a.treatmentId) ? "none" : treatments[a.treatmentId].group} className="h-28 md:h-40" />
        <div className="wrap grid gap-x-16 gap-y-8 pt-8 pb-12 md:grid-cols-[1.3fr_1fr] md:pt-12">
          <div className="flex flex-col gap-7">
            {a.urgent && open && <UrgentHelp urgent={site.urgent} phone={site.phone} />}
            {a.status !== "cancelled" && <section aria-labelledby="progress"><h2 id="progress" className="text-2xl font-bold">Progress</h2>
              {moved && <p className="mt-2 rounded-lg bg-mint p-3 font-medium">The clinic changed your time. It is now {formatLongDay(a.start)}, {formatTime(a.start)}, with {a.dentist}.</p>}
              <Progress current={flow.indexOf(a.status)} stages={flow.map((s) => ({ key: s, label: names[s]![0], text: names[s]![1], at: eventAt(s) }))} /></section>}
            {open && <section className="rounded-2xl bg-mint p-4 md:p-6"><h2 className="text-xl font-bold">Before you come</h2><ul className="mt-2 list-disc pl-5"><li className="py-0.5">Bring a list of your medicines and any allergies.</li><li className="py-0.5">Bring earlier dental X-rays, if you have them.</li><li className="py-0.5">{site.parking}</li></ul></section>}
          </div>
          <aside aria-label="Appointment details" className="h-fit rounded-2xl border bg-surface p-4 md:p-6">
            <p className="text-muted-foreground">Request ID</p><p className="num text-2xl font-bold">{a.publicId}</p>
            <dl className="mt-4 border-t">{([["Patient", a.name], ["Reason", a.urgent ? `Urgent: ${a.treatment.toLowerCase()}` : a.treatment], ["Dentist", a.dentist], ["When", `${formatLongDay(a.start)}, ${formatTime(a.start)}`], ["Where", site.address.join(", ")]] as const).map(([k, v]) => <div key={k} className="grid grid-cols-[5rem_1fr] gap-3 border-b py-2.5"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium break-words">{v}</dd></div>)}</dl>
            <div className="mt-5 flex flex-col gap-2"><CopyLink noun="appointment" /><div className="grid grid-cols-2 gap-2"><ContactLink kind="call" className={buttonVariants({ variant: "outline", className: "px-2" })} /><ContactLink kind="whatsapp" text={`Hello ${site.name}, my request ID is ${a.publicId}.`} className={buttonVariants({ variant: "outline", className: "px-2" })} /></div></div>
            <p className="mt-3 text-base text-muted-foreground">Keep the link private. Anyone who has it can see this page.</p>
          </aside>
        </div>
      </main>
      <Footer site={site} />
    </>
  );
}
