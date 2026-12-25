import { CalendarCheck, Clock, Inbox, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AutoRefresh } from "@990labs/core/admin/auto-refresh";
import { ColumnChart } from "@990labs/core/admin/charts";
import { Empty, PageHead, Panel, Stat } from "@990labs/core/admin/parts";
import { formatDay, formatLongDay, formatTime, indiaTime } from "@990labs/core/lib/time";
import { QuickStep } from "@/components/admin/actions";
import { StatusTag, UrgentTag } from "@/components/admin/tags";
import { getDb } from "@/db/client";
import { dashboard, type Visit } from "@/server/admin";
import { currentAdmin } from "@/server/session";

const Row = ({ v, now, showDay = false }: { v: Visit; now: Date; showDay?: boolean }) => (
  <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t py-3 first:border-t-0">
    <Link prefetch={false} href={`/admin/bookings/${v.id}`} className="group min-w-0 flex-1 basis-56">
      <span className="num block text-base text-muted-foreground">{showDay && `${formatDay(v.start)}, `}{formatTime(v.start)}, {v.dentist}</span>
      <strong className="block leading-snug underline decoration-transparent underline-offset-4 group-hover:decoration-current">{v.name}</strong><span className="block text-base leading-snug">{v.treatment}{v.under18 && ", under 18"}</span>
    </Link>
    <span className="flex flex-wrap items-center gap-2">{v.urgent && <UrgentTag />}{!showDay && <StatusTag status={v.status} />}<QuickStep id={v.id} status={v.status} name={v.name} started={v.start <= now} /></span>
  </li>
);
const link = "inline-flex min-h-11 items-center font-medium text-brand-text underline underline-offset-4";

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const admin = await currentAdmin((await params).site);
  if (!admin) redirect("/admin/login");
  const now = new Date();
  const d = await dashboard(await getDb(), admin.siteId, now);
  return (
    <div className="wrap pt-6 pb-14">
      <AutoRefresh fresh={d.waiting.length} noun="request" />
      <PageHead title={formatLongDay(indiaTime(d.today, "12:00"))}>{d.visits.length === 1 ? "1 appointment" : `${d.visits.length} appointments`} today.</PageHead>
      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat icon={Inbox} label="Waiting for you to confirm" value={d.waiting.length} href="#waiting" strong={d.waiting.length > 0} />
        <Stat icon={TriangleAlert} label="Urgent requests" value={d.urgent} href="#waiting" />
        <Stat icon={Clock} label="Next patient today" value={d.next ? formatTime(d.next) : "None"} href="/admin/calendar" />
        <Stat icon={CalendarCheck} label="Finished, not marked" value={d.toClose} href="#today" />
      </ul>
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1.25fr_1fr]">
        <div className="xl:order-2"><Panel id="waiting" title="Awaiting confirmation">{d.waiting.length ? <><ul>{d.waiting.slice(0, 6).map((v) => <Row key={v.id} v={v} now={now} showDay />)}</ul>{d.waiting.length > 6 && <Link href="/admin/bookings?status=requested" className={link}>See all {d.waiting.length} requests</Link>}</> : <Empty title="Nothing to confirm.">New requests appear here by themselves.</Empty>}</Panel></div>
        <div className="flex flex-col gap-6">
          <Panel id="today" title="Today's schedule" action={<Link href="/admin/calendar" className={link}>Open calendar</Link>}>{d.visits.length ? <ul>{d.visits.map((v) => <Row key={v.id} v={v} now={now} />)}</ul> : <Empty title="No appointments today.">They appear here in time order.</Empty>}</Panel>
          <Panel title="Appointments in the next 7 days"><ColumnChart unit="appointment" data={d.week.map((w, i) => ({ label: i ? formatDay(indiaTime(w.day, "12:00")).split(",")[0]! : "Today", full: formatDay(indiaTime(w.day, "12:00")), n: w.n, href: `/admin/calendar?day=${w.day}` }))} /></Panel>
        </div>
      </div>
    </div>
  );
}
