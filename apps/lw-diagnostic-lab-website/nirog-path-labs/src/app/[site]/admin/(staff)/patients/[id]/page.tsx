import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PatientContact } from "@990labs/core/admin/record";
import { siteById } from "../../../../../../../sites";
import { Panel } from "@990labs/core/admin/parts";
import { StatusTag } from "@/components/admin/status-tag";
import { buttonVariants } from "@990labs/core/ui/button";
import { getDb } from "@/db/client";
import { rupees } from "@990labs/core/lib/money";
import { formatDay, formatRange } from "@990labs/core/lib/time";
import { patientDetail } from "@/server/portal";
import { currentAdmin } from "@/server/session";

export default async function Page({ params }: { params: Promise<{ site: string; id: string }> }) {
  const { site, id } = await params;
  const admin = await currentAdmin(site);
  if (!admin) redirect("/admin/login");
  const p = await patientDetail(await getDb(), admin.siteId, id);
  if (!p) notFound();
  const kept = p.visits.filter((v) => v.status !== "cancelled");
  return (
    <div className="wrap pt-3 pb-14">
      <Link href="/admin/patients" className="inline-flex min-h-11 items-center font-medium text-brand-text underline underline-offset-4">All patients</Link>
      <div className="mt-1 mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="heading">{p.name}</h1><p className="num mt-1">{p.age} years, {p.mobile}</p></div>
        <div className="flex flex-wrap gap-2"><PatientContact mobile={p.mobile} text={`Hello from ${siteById(site)?.name}. This is about your booking ${p.visits[0]!.publicId}.`} /><Link href={`/admin/new?for=${id}`} className={buttonVariants({ size: "sm" })}>Book again</Link></div>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Panel title={p.visits.length === 1 ? "1 booking" : `${p.visits.length} bookings`}>
          <ul>{p.visits.map((v) => (
            <li key={v.id} className="border-t first:border-t-0"><Link prefetch={false} href={`/admin/bookings/${v.id}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 hover:bg-tint">
              <span className="min-w-0 flex-1 basis-52"><strong className="num block">{formatDay(v.start)}, {formatRange(v.start, v.end)}</strong><span className="block text-base leading-snug">{v.items}</span></span>
              <span className="num font-bold">{rupees(v.total)}</span><StatusTag status={v.status} />
            </Link></li>
          ))}</ul>
        </Panel>
        <Panel title="Details">
          <dl>{([["Value of bookings", rupees(kept.reduce((n, v) => n + v.total, 0))], ["Last address", p.address ? `${p.address.address}, ${p.address.pin}` : "None, lab visits only"], ["Same phone number", p.family.length ? <span className="flex flex-col">{p.family.map((f) => <Link key={f.id} className="inline-flex min-h-11 items-center underline underline-offset-4" href={`/admin/patients/${f.id}`}>{f.name}</Link>)}</span> : "Nobody else"]] as [string, React.ReactNode][]).map(([k, v]) => <div key={k} className="border-t py-2.5 first:border-t-0"><dt className="text-base text-muted-foreground">{k}</dt><dd className="num font-medium break-words">{v}</dd></div>)}</dl>
        </Panel>
      </div>
    </div>
  );
}
