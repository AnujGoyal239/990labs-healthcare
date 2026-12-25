import { CalendarCheck, CircleX, House, IndianRupee } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { siteById } from "../../../../../../sites";
import { BarList, ColumnChart } from "@990labs/core/admin/charts";
import { Empty, PageHead, Panel, Stat } from "@990labs/core/admin/parts";
import { getDb } from "@/db/client";
import { rupees } from "@990labs/core/lib/money";
import { formatClock, formatDay, indiaTime } from "@990labs/core/lib/time";
import { cn } from "cn";
import { insights } from "@/server/portal";
import { currentAdmin } from "@/server/session";

const ranges = [7, 30, 90];
const dayName = (d: string) => formatDay(indiaTime(d, "12:00"));
const short = (d: string) => dayName(d).split(", ")[1]!;

export default async function Page({ params, searchParams }: { params: Promise<{ site: string }>; searchParams: Promise<{ days?: string }> }) {
  const { site: siteId } = await params;
  const admin = await currentAdmin(siteId);
  if (!admin) redirect("/admin/login");
  const site = siteById(siteId);
  if (!site) notFound();
  const asked = Number((await searchParams).days);
  const days = ranges.includes(asked) ? asked : 30;
  const r = await insights(await getDb(), site, days);
  const percent = r.bookings ? Math.round((r.home / r.bookings) * 100) : 0;
  return (
    <div className="wrap pt-6 pb-14">
      <PageHead title="Insights">Visits from {short(r.from)} to {short(r.to)}.</PageHead>
      <nav aria-label="Period" className="mb-5 flex gap-2">{ranges.map((n) => <Link key={n} href={`/admin/insights?days=${n}`} aria-current={n === days ? "page" : undefined} className={cn("inline-flex min-h-11 items-center rounded-md px-4 font-bold", n === days ? "bg-foreground text-background" : "bg-tint-strong")}>{n} days</Link>)}</nav>
      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat icon={CalendarCheck} label="Visits" value={r.bookings} />
        <Stat icon={IndianRupee} label="Value of bookings" value={rupees(r.value)} />
        <Stat icon={House} label="Collected at home" value={`${percent}%`} />
        <Stat icon={CircleX} label="Cancelled" value={r.cancelled} />
      </ul>
      {r.bookings ? (
        <div className="mt-6 grid items-start gap-6 xl:grid-cols-2">
          <div className="xl:col-span-2"><Panel title={days > 31 ? "Visits each week" : "Visits each day"}><ColumnChart unit="visit" tall data={r.columns.map((c) => ({ label: short(c.end), full: c.start === c.end ? dayName(c.start) : `${short(c.start)} to ${short(c.end)}`, n: c.n }))} /></Panel></div>
          <Panel title="Most booked tests and packages"><BarList unit="booking" data={r.top} /></Panel>
          <div className="flex flex-col gap-6">
            <Panel title="Home visits by area">{r.areas.length ? <BarList unit="visit" data={r.areas} /> : <Empty title="No home visits.">None in this period.</Empty>}</Panel>
            <Panel title="Visits by start time"><ColumnChart unit="visit" data={r.hours.map((h) => { const t = formatClock(`${String(h.hour).padStart(2, "0")}:00`); return { label: t, full: `From ${t}`, n: h.n }; })} /></Panel>
          </div>
        </div>
      ) : <div className="mt-6"><Empty title="No visits in this period.">Choose a longer period.</Empty></div>}
      <p className="mt-6 text-base text-muted-foreground">Value is the total price of bookings that were not cancelled. It does not show whether a patient has paid.</p>
    </div>
  );
}
