import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CopyStatusLink, NoteForm, PatientContact } from "@990labs/core/admin/record";
import { siteById } from "../../../../../../../sites";
import { MoveTime, StatusActions } from "@/components/admin/booking-actions";
import { StatusTag } from "@/components/admin/status-tag";
import { buttonVariants } from "@990labs/core/ui/button";
import { getDb } from "@/db/client";
import { rupees } from "@990labs/core/lib/money";
import { statusLabel } from "@/lib/status";
import { formatDay, formatLongDay, formatRange, formatTime } from "@990labs/core/lib/time";
import { bookingDetail } from "@/server/admin";
import { currentAdmin } from "@/server/session";

export default async function Page({ params }: { params: Promise<{ site: string; id: string }> }) {
  const { site, id } = await params;
  const admin = await currentAdmin(site);
  if (!admin) redirect("/admin/login");
  const b = await bookingDetail(await getDb(), admin.siteId, id);
  if (!b) notFound();
  const facts: [string, React.ReactNode][] = [
    ["When", <>{formatLongDay(b.start)}<br />{formatRange(b.start, b.end)}</>],
    ["Where", b.mode === "home" ? <>Home collection<br />{b.address}, {b.pin}</> : "Lab visit"],
    ["Patient", `${b.name}, ${b.age} years`],
    ["Mobile", <span key="m" className="num">{b.mobile}</span>],
    ["Consent", `Given ${formatDay(b.consentAt)}, ${formatTime(b.consentAt)}`],
  ];
  return (
    <div className="wrap pt-3 pb-14">
      <Link href="/admin/bookings" className="inline-flex min-h-11 items-center font-medium text-brand-text underline underline-offset-4">All bookings</Link>
      <div className="mt-1 mb-5 flex flex-wrap items-center gap-x-4 gap-y-2"><h1 className="heading num">{b.publicId}</h1><StatusTag status={b.status} /></div>
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[1.3fr_1fr]">
        <div className="flex flex-col gap-6">
          <StatusActions key={b.status} id={b.id} status={b.status} />
          {(b.status === "new" || b.status === "confirmed") && <MoveTime key={b.slotId} id={b.id} mode={b.mode} />}
          <dl className="border-t">{facts.map(([k, v]) => <div key={k} className="grid grid-cols-[5.5rem_1fr] gap-3 border-b py-2.5"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium break-words">{v}</dd></div>)}</dl>
          <div className="flex flex-wrap gap-2"><PatientContact mobile={b.mobile} text={`Hello from ${siteById(site)?.name}. This is about your booking ${b.publicId}.`} /><CopyStatusLink path={b.patientPath} /><Link href={`/admin/patients/${b.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>Patient history</Link></div>
          <section aria-label="Price">
            <ul className="border-t">
              {b.items.map((i) => <li key={i.itemType + i.itemId} className="flex justify-between gap-3 border-b py-2.5"><span>{i.name}</span><span className="num">{rupees(i.price)}</span></li>)}
              {b.fee > 0 && <li className="flex justify-between gap-3 border-b py-2.5"><span>Home collection</span><span className="num">{rupees(b.fee)}</span></li>}
            </ul>
            <p className="flex justify-between py-2.5 text-lg font-bold"><span>To collect</span><span className="num">{rupees(b.total)}</span></p>
          </section>
        </div>
        <div className="flex flex-col gap-8">
          <NoteForm path={`/api/admin/bookings/${b.id}`} note={b.note} />
          <section>
            <h2 className="text-xl font-bold">History</h2>
            <ol className="mt-2 border-t">{b.events.map((e) => <li key={e.id} className="border-b py-2.5"><strong>{e.note ?? statusLabel[e.status]}</strong><span className="num block text-base text-muted-foreground">{formatDay(e.at)}, {formatTime(e.at)}, by {e.by ?? (e.status === "new" ? "the patient" : "a removed account")}</span></li>)}</ol>
          </section>
        </div>
      </div>
    </div>
  );
}
