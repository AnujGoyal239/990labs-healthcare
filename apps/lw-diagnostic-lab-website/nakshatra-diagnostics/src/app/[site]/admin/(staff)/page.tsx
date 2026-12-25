import { FlaskConical, House, IndianRupee, Inbox } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AutoRefresh } from "@990labs/core/admin/auto-refresh";
import { ColumnChart } from "@990labs/core/admin/charts";
import { NextStatus } from "@/components/admin/booking-actions";
import { Empty, PageHead, Panel, Stat } from "@990labs/core/admin/parts";
import { StatusTag } from "@/components/admin/status-tag";
import { getDb } from "@/db/client";
import { rupees } from "@990labs/core/lib/money";
import { formatDay, formatLongDay, formatRange, indiaTime } from "@990labs/core/lib/time";
import { dashboard, type Visit } from "@/server/portal";
import { currentAdmin } from "@/server/session";

const Row = ({ v, showDay = false }: { v: Visit; showDay?: boolean }) => (
  <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t py-3 first:border-t-0">
    <Link prefetch={false} href={`/admin/bookings/${v.id}`} className="group min-w-0 flex-1 basis-56">
      <span className="num block text-base text-muted-foreground">{showDay && `${formatDay(v.start)}, `}{formatRange(v.start, v.end)}, {v.mode === "home" ? `home, ${v.pin}` : "lab visit"}</span>
      <strong className="block leading-snug underline decoration-transparent underline-offset-4 group-hover:decoration-current">{v.name}</strong>
      <span className="block text-base leading-snug">{v.items}</span>
    </Link>
    <span className="flex items-center gap-3">{!showDay && <StatusTag status={v.status} />}<NextStatus id={v.id} status={v.status} name={v.name} /></span>
  </li>
);

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  const { site: siteId } = await params;
  const admin = await currentAdmin(siteId);
  if (!admin) redirect("/admin/login");
  const d = await dashboard(await getDb(), admin.siteId);
  return (
    <div className="wrap pt-6 pb-14">
      <AutoRefresh fresh={d.fresh.length} />
      <PageHead title={formatLongDay(indiaTime(d.today, "12:00"))}>{d.visits.length === 1 ? "1 visit" : `${d.visits.length} visits`} today, {d.home} at home.</PageHead>
      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat icon={Inbox} label="New, to confirm" value={d.fresh.length} href="#new" strong={d.fresh.length > 0} />
        <Stat icon={House} label="Home visits today" value={d.home} href="/admin/schedule" />
        <Stat icon={FlaskConical} label="Reports to finish" value={d.waiting} href="/admin/bookings?status=collected" />
        <Stat icon={IndianRupee} label="To collect today" value={rupees(d.toCollect)} href="/admin/schedule" />
      </ul>
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1.25fr_1fr]">
        <Panel title="Today's visits" action={<Link href="/admin/schedule" className="inline-flex min-h-11 items-center font-medium text-brand-text underline underline-offset-4">Open schedule</Link>}>
          {d.visits.length ? <ul>{d.visits.map((v) => <Row key={v.id} v={v} />)}</ul> : <Empty title="No visits today.">Bookings for today appear here in time order.</Empty>}
        </Panel>
        <div className="flex flex-col gap-6">
          <Panel id="new" title="New bookings">
            {d.fresh.length ? <><ul>{d.fresh.slice(0, 6).map((v) => <Row key={v.id} v={v} showDay />)}</ul>{d.fresh.length > 6 && <Link href="/admin/bookings?status=new" className="inline-flex min-h-11 items-center font-medium text-brand-text underline underline-offset-4">See all {d.fresh.length} new bookings</Link>}</> : <Empty title="Nothing to confirm.">New bookings appear here by themselves.</Empty>}
          </Panel>
          <Panel title="Visits in the next 7 days">
            <ColumnChart unit="visit" data={d.week.map((w, i) => ({ label: i ? formatDay(indiaTime(w.day, "12:00")).split(",")[0]! : "Today", full: formatDay(indiaTime(w.day, "12:00")), n: w.n, href: `/admin/schedule?day=${w.day}` }))} />
          </Panel>
        </div>
      </div>
    </div>
  );
}
