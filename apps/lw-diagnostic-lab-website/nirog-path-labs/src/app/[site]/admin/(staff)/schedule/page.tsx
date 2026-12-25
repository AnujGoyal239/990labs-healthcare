import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { siteById } from "../../../../../../sites";
import { AutoRefresh } from "@990labs/core/admin/auto-refresh";
import { Empty, PageHead } from "@990labs/core/admin/parts";
import { CloseTime, DayPicker, PrintButton } from "@/components/admin/schedule-actions";
import { StatusTag } from "@/components/admin/status-tag";
import { buttonVariants } from "@990labs/core/ui/button";
import { getDb } from "@/db/client";
import { rupees } from "@990labs/core/lib/money";
import { addDays, formatLongDay, formatRange, indiaDay, indiaTime } from "@990labs/core/lib/time";
import { cn } from "cn";
import { daySchedule, isDay, type DaySlot } from "@/server/portal";
import { currentAdmin } from "@/server/session";

/** One small tube for each place. Filled tubes are booked. */
const Places = ({ used, capacity }: { used: number; capacity: number }) => (
  <span aria-hidden className="flex gap-1 print:hidden">{Array.from({ length: Math.max(used, capacity) }, (_, i) => (
    <span key={i} className="flex w-2.5 flex-col items-center"><span className={cn("h-1.5 w-2.5 rounded-t-[2px]", i < used ? "bg-brand-text" : "bg-input")} /><span className={cn("h-4 w-2 rounded-b-full border-2 border-t-0", i < used ? "border-brand-text bg-brand-text" : "border-input")} /></span>
  ))}</span>
);

function Column({ title, slots, day }: { title: string; slots: DaySlot[]; day: string }) {
  const booked = slots.reduce((n, s) => n + s.visits.length, 0);
  return (
    <section aria-label={title} className="min-w-0">
      <h2 className="flex items-baseline justify-between gap-3 border-b-2 border-foreground pb-2 text-xl font-bold">{title}<span className="num text-base font-medium">{booked} booked</span></h2>
      {slots.length ? <ol>{slots.map((s) => (
        <li key={s.id} className={cn("border-b py-3 print:break-inside-avoid", !s.visits.length && "print:hidden")}>
          <div className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1">
            <h3 className="num font-sans font-bold">{formatRange(s.start, s.end)}</h3>
            <Places used={s.visits.length} capacity={s.capacity} />
            <span className="num text-base text-muted-foreground">{s.closed ? "Closed to new bookings" : `${s.visits.length} of ${s.capacity} booked`}</span>
            {!s.over && <span className="ml-auto print:hidden"><CloseTime day={day} id={s.id} closed={s.closed} time={`${formatRange(s.start, s.end)}, ${title.toLowerCase()}`} /></span>}
          </div>
          {s.visits.length > 0 && <ul className="mt-1 flex flex-col gap-2">{s.visits.map((v) => (
            <li key={v.id}><Link prefetch={false} href={`/admin/bookings/${v.id}`} className="block rounded-md bg-tint px-3 py-2.5 hover:bg-tint-strong print:border print:bg-transparent">
              <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"><strong>{v.name}, {v.age}</strong><StatusTag status={v.status} /></span>
              <span className="block text-base leading-snug">{v.items}</span>
              {v.address && <span className="block text-base leading-snug">{v.address}, {v.pin}</span>}
              <span className="num block text-base">{v.mobile}, {rupees(v.total)} to pay</span>
              {v.note && <span className="block text-base leading-snug font-medium">Note: {v.note}</span>}
            </Link></li>
          ))}</ul>}
        </li>
      ))}</ol> : <div className="pt-4"><Empty title="Closed on this day.">No times are offered. Choose another day.</Empty></div>}
    </section>
  );
}

export default async function Page({ params, searchParams }: { params: Promise<{ site: string }>; searchParams: Promise<{ day?: string }> }) {
  const { site: siteId } = await params;
  const admin = await currentAdmin(siteId);
  if (!admin) redirect("/admin/login");
  const site = siteById(siteId);
  if (!site) notFound();
  const today = indiaDay(new Date());
  const asked = (await searchParams).day;
  const day = isDay(asked) ? asked : today;
  const s = await daySchedule(await getDb(), site, day);
  const step = buttonVariants({ variant: "outline", size: "sm", className: "px-3" });
  return (
    <div className="wrap pt-6 pb-14">
      <AutoRefresh />
      <PageHead title={formatLongDay(indiaTime(day, "12:00"))} action={<PrintButton />}>{day === today ? "Today's schedule." : "Schedule for this day."} Close a time to stop new bookings for it.</PageHead>
      <div className="mb-6 flex flex-wrap items-end gap-2 print:hidden">
        <Link href={`/admin/schedule?day=${addDays(day, -1)}`} aria-label="Previous day" className={step}><ChevronLeft aria-hidden /></Link>
        <Link href="/admin/schedule" className={step} aria-current={day === today ? "date" : undefined}>Today</Link>
        <Link href={`/admin/schedule?day=${addDays(day, 1)}`} aria-label="Next day" className={step}><ChevronRight aria-hidden /></Link>
        <DayPicker key={day} day={day} />
      </div>
      <div className="grid gap-x-10 gap-y-8 xl:grid-cols-2"><Column title="Home visits" slots={s.home} day={day} /><Column title="Lab visits" slots={s.lab} day={day} /></div>
    </div>
  );
}
