import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { cn } from "cn";
import { AutoRefresh } from "@990labs/core/admin/auto-refresh";
import { Empty, PageHead } from "@990labs/core/admin/parts";
import { addDays, formatClock, formatLongDay, formatRange, indiaDay, indiaTime } from "@990labs/core/lib/time";
import { Button, buttonVariants } from "@990labs/core/ui/button";
import { inputClass } from "@990labs/core/ui/input";
import { getDb } from "@/db/client";
import type { Status } from "@/db/schema";
import { statusLabel } from "@/lib/status";
import { dayDiary } from "@/server/admin";
import { currentAdmin } from "@/server/session";

const PX = 1.6; // Pixels for each minute, so a 30-minute visit is easy to tap.
const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const look: Record<Status, string> = { requested: "border-dashed border-primary bg-surface", confirmed: "border-primary bg-tint-strong", completed: "border-foreground bg-tint", no_show: "border-destructive bg-destructive-tint", cancelled: "" };

export default async function Page({ params, searchParams }: { params: Promise<{ site: string }>; searchParams: Promise<{ day?: string }> }) {
  const admin = await currentAdmin((await params).site);
  if (!admin) redirect("/admin/login");
  const today = indiaDay(new Date());
  const asked = z.iso.date().safeParse((await searchParams).day);
  const day = asked.success ? asked.data : today;
  const columns = await dayDiary(await getDb(), admin.siteId, day);
  const fromMidnight = (d: Date) => (d.getTime() - indiaTime(day, "00:00").getTime()) / 60_000;
  const open = columns.filter((c) => (c.work && !c.away) || c.visits.length);
  const starts = open.flatMap((c) => [...(c.work ? [mins(c.work.start)] : []), ...c.visits.map((v) => fromMidnight(v.start))]);
  const ends = open.flatMap((c) => [...(c.work ? [mins(c.work.end)] : []), ...c.visits.map((v) => fromMidnight(v.end))]);
  const top = Math.floor(Math.min(...starts) / 60) * 60;
  const bottom = Math.ceil(Math.max(...ends) / 60) * 60;
  const nav = buttonVariants({ variant: "outline", size: "sm" });
  const total = columns.reduce((n, c) => n + c.visits.length, 0);
  return (
    <div className="wrap pt-6 pb-14">
      <AutoRefresh />
      <PageHead title={formatLongDay(indiaTime(day, "12:00"))}>{total === 1 ? "1 appointment" : `${total} appointments`}. A dashed box is waiting to be confirmed.</PageHead>
      <div className="mb-5 flex flex-wrap items-end gap-2 print:hidden">
        <Link href={`/admin/calendar?day=${addDays(day, -1)}`} className={nav}><ChevronLeft aria-hidden />Day before</Link>
        {day !== today && <Link href="/admin/calendar" className={nav}>Today</Link>}
        <Link href={`/admin/calendar?day=${addDays(day, 1)}`} className={nav}>Next day<ChevronRight aria-hidden /></Link>
        <form method="get" className="flex items-end gap-2"><label><span className="sr-only">Choose a date</span><input key={day} type="date" name="day" defaultValue={day} className={cn(inputClass, "min-h-11 text-base")} /></label><Button type="submit" size="sm" variant="outline">Show day</Button></form>
      </div>
      {!open.length ? <Empty title="Nobody is working on this day.">Choose another day.</Empty> : (
        <div className="overflow-x-auto rounded-lg border bg-surface"><div className="grid" style={{ gridTemplateColumns: `3.5rem repeat(${columns.length}, minmax(8.5rem, 1fr))` }}>
          <span className="border-b" />{columns.map((c) => <h2 key={c.id} className="border-b border-l px-2 py-2.5 text-base leading-tight font-bold md:px-3 md:text-lg">{c.name}{(c.away || !c.work) && <span className="block text-base font-normal text-muted-foreground">{c.away ? "On leave" : "Day off"}</span>}</h2>)}
          <div aria-hidden className="relative" style={{ height: (bottom - top) * PX }}>{Array.from({ length: (bottom - top) / 60 }, (_, i) => <span key={i} className="num absolute right-1.5 text-sm text-muted-foreground" style={{ top: i * 60 * PX + 2 }}>{formatClock(`${String(top / 60 + i).padStart(2, "0")}:00`)}</span>)}</div>
          {columns.map((c) => {
            const box = (a: number, b: number) => ({ top: (a - top) * PX, height: (b - a) * PX });
            const off = c.away || !c.work ? [[top, bottom]] : [[top, mins(c.work.start)], ...c.work.breaks.map((b) => [mins(b.start), mins(b.end)]), [mins(c.work.end), bottom]];
            return (
              <div key={c.id} className="relative border-l" style={{ backgroundImage: `repeating-linear-gradient(to bottom, var(--border) 0 1px, transparent 1px ${60 * PX}px)` }}>
                {off.filter(([a, b]) => b! > a!).map(([a, b]) => <span key={a} aria-hidden className="absolute inset-x-0 flex items-center justify-center bg-mint/70 text-sm" style={box(a!, b!)}>{c.work && !c.away && a! > mins(c.work.start) && b! < mins(c.work.end) ? "Break" : ""}</span>)}
                <ul>{c.visits.map((v) => <li key={v.id} className="absolute inset-x-1 py-px" style={box(fromMidnight(v.start), fromMidnight(v.end))}><Link prefetch={false} href={`/admin/bookings/${v.id}`} className={cn("block h-full overflow-hidden rounded-md border-2 px-2 py-0.5 text-[0.9375rem] leading-tight hover:shadow-[0_0_0_2px_var(--text)]", look[v.status])}><strong className="block truncate">{v.urgent && "Urgent: "}{v.name}</strong><span className="block truncate">{v.treatment}</span><span className="sr-only">, {formatRange(v.start, v.end)}, {statusLabel[v.status]}</span></Link></li>)}</ul>
              </div>
            );
          })}
        </div></div>
      )}
      <p className="mt-4 text-base text-muted-foreground">Working hours, breaks and leave come from the settings file. Editing them here is not part of this demo.</p>
    </div>
  );
}
