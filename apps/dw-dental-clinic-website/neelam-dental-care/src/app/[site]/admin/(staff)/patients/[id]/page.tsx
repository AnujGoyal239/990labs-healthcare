import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Panel } from "@990labs/core/admin/parts";
import { PatientContact } from "@990labs/core/admin/record";
import { formatDay, formatTime } from "@990labs/core/lib/time";
import { buttonVariants } from "@990labs/core/ui/button";
import { siteById } from "../../../../../../../sites";
import { StatusTag } from "@/components/admin/tags";
import { getDb } from "@/db/client";
import { patientDetail } from "@/server/admin";
import { currentAdmin } from "@/server/session";

export default async function Page({ params }: { params: Promise<{ site: string; id: string }> }) {
  const { site, id } = await params;
  const admin = await currentAdmin(site);
  if (!admin) redirect("/admin/login");
  const p = await patientDetail(await getDb(), admin.siteId, id);
  if (!p) notFound();
  const facts: [string, React.ReactNode][] = [["Age", p.under18 ? "Under 18" : "18 or over"], ...(p.guardian ? [["Guardian", p.guardian] as [string, React.ReactNode]] : []), ["Missed visits", p.visits.filter((v) => v.status === "no_show").length],
    ["Same phone number", p.family.length ? <span className="flex flex-col">{p.family.map((f) => <Link key={f.id} className="inline-flex min-h-11 items-center underline underline-offset-4" href={`/admin/patients/${f.id}`}>{f.name}</Link>)}</span> : "Nobody else"]];
  return (
    <div className="wrap pt-3 pb-14">
      <Link href="/admin/patients" className="inline-flex min-h-11 items-center font-medium text-brand-text underline underline-offset-4">All patients</Link>
      <div className="mt-1 mb-6 flex flex-wrap items-end justify-between gap-4"><div><h1 className="heading">{p.name}</h1><p className="num mt-1">{p.mobile}</p></div>
        <div className="flex flex-wrap gap-2"><PatientContact mobile={p.mobile} text={`Hello from ${siteById(site)?.name}. This is about your appointment ${p.visits[0]!.publicId}.`} /><Link href={`/admin/new?for=${id}`} className={buttonVariants({ size: "sm" })}>Book again</Link></div></div>
      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Panel title={p.visits.length === 1 ? "1 appointment" : `${p.visits.length} appointments`}><ul>{p.visits.map((v) => <li key={v.id} className="border-t first:border-t-0"><Link prefetch={false} href={`/admin/bookings/${v.id}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 hover:bg-tint"><span className="min-w-0 flex-1 basis-52"><strong className="num block">{formatDay(v.start)}, {formatTime(v.start)}</strong><span className="block text-base leading-snug">{v.treatment}, {v.dentist}</span></span><StatusTag status={v.status} /></Link></li>)}</ul></Panel>
        <Panel title="Details"><dl>{facts.map(([k, v]) => <div key={k} className="border-t py-2.5 first:border-t-0"><dt className="text-base text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl></Panel>
      </div>
    </div>
  );
}
