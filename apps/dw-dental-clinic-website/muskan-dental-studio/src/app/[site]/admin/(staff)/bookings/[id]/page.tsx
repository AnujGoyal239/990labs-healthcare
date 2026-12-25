import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CopyStatusLink, NoteForm, PatientContact } from "@990labs/core/admin/record";
import { formatDay, formatLongDay, formatRange, formatTime } from "@990labs/core/lib/time";
import { buttonVariants } from "@990labs/core/ui/button";
import { siteById } from "../../../../../../../sites";
import { MoveForm, StatusActions } from "@/components/admin/actions";
import { StatusTag, UrgentTag } from "@/components/admin/tags";
import { getDb } from "@/db/client";
import { appointmentDetail } from "@/server/admin";
import { currentAdmin } from "@/server/session";

export default async function Page({ params }: { params: Promise<{ site: string; id: string }> }) {
  const { site, id } = await params;
  const admin = await currentAdmin(site);
  if (!admin) redirect("/admin/login");
  const a = await appointmentDetail(await getDb(), admin.siteId, id);
  if (!a) notFound();
  const facts: [string, React.ReactNode][] = [
    ["When", <>{formatLongDay(a.start)}<br />{formatRange(a.start, a.end)}</>], ["Reason", a.treatment], ["Dentist", <>{a.dentist}{a.anyDentist && <span className="block text-base font-normal text-muted-foreground">Patient asked for any available dentist</span>}</>],
    ["Patient", <>{a.name}<span className="block text-base font-normal">{a.returning ? "Been here before" : "New patient"}{a.under18 && ", under 18"}</span></>],
    ...(a.guardian ? [["Guardian", a.guardian] as [string, React.ReactNode]] : []), ["Mobile", <span key="m" className="num">{a.mobile}</span>],
    ...(a.patientNote ? [["Their note", a.patientNote] as [string, React.ReactNode]] : []), ["Consent", `Given ${a.guardian ? "by the guardian, " : ""}${formatDay(a.consentAt)}, ${formatTime(a.consentAt)}`],
  ];
  return (
    <div className="wrap pt-3 pb-14">
      <Link href="/admin/bookings" className="inline-flex min-h-11 items-center font-medium text-brand-text underline underline-offset-4">All bookings</Link>
      <div className="mt-1 mb-5 flex flex-wrap items-center gap-x-3 gap-y-2"><h1 className="heading num">{a.publicId}</h1><StatusTag status={a.status} />{a.urgent && <UrgentTag />}</div>
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[1.3fr_1fr]">
        <div className="flex flex-col gap-6">
          <StatusActions key={a.status} id={a.id} status={a.status} started={a.start <= new Date()} />
          {(a.status === "requested" || a.status === "confirmed") && <MoveForm key={a.start.toISOString() + a.dentistId} id={a.id} treatment={a.treatmentId} dentist={a.dentistId} />}
          <dl className="border-t">{facts.map(([k, v]) => <div key={k} className="grid grid-cols-[6rem_1fr] gap-3 border-b py-2.5"><dt className="text-muted-foreground">{k}</dt><dd className="min-w-0 font-medium break-words">{v}</dd></div>)}</dl>
          <div className="flex flex-wrap gap-2"><PatientContact mobile={a.mobile} text={`Hello from ${siteById(site)?.name}. This is about your appointment ${a.publicId}.`} /><CopyStatusLink path={a.patientPath} /><Link href={`/admin/patients/${a.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>Patient history</Link></div>
        </div>
        <div className="flex flex-col gap-8"><NoteForm path={`/api/admin/bookings/${a.id}`} note={a.note} />
          <section><h2 className="text-xl font-bold">History</h2><ol className="mt-2 border-t">{a.events.map((e) => <li key={e.id} className="border-b py-2.5"><strong>{e.text}</strong><span className="num block text-base break-words text-muted-foreground">{formatDay(e.at)}, {formatTime(e.at)}, by {e.by}</span></li>)}</ol></section></div>
      </div>
    </div>
  );
}
