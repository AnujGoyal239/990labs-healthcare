"use client";
import Link from "next/link";
import { cn } from "cn";
import { useList } from "@990labs/core/admin/use-list";
import { formatDay, formatTime } from "@990labs/core/lib/time";
import { Button } from "@990labs/core/ui/button";
import { inputClass } from "@990labs/core/ui/input";
import { useSite } from "@/components/site/provider";
import { statusLabel } from "@/lib/status";
import type { AppointmentList, Filter } from "@/server/admin";
import { StatusTag, UrgentTag } from "./tags";

const EMPTY: Filter = { q: "", date: "", dentist: "", status: "", limit: 50 };

export function Board({ first, status = "" }: { first: AppointmentList; status?: Filter["status"] }) {
  const site = useSite();
  const { list, filter, set: change, problem, loading, retry } = useList<AppointmentList, Filter>({ path: "/api/admin/bookings", first, start: { ...EMPTY, status }, waiting: (l) => l.summary.waiting, noun: "request" });
  const set = (p: Partial<Filter>) => change({ limit: 50, ...p });
  const active = !!(filter.q || filter.date || filter.status || filter.dentist);
  const field = cn(inputClass, "min-h-11 text-base");
  const quick = "min-h-11 rounded-md bg-tint-strong px-4 text-base font-bold hover:bg-[color-mix(in_oklch,var(--tint-strong),var(--text)_10%)]";
  return (
    <div>
      <div className="flex flex-wrap gap-2"><button type="button" className={quick} onClick={() => set({ ...EMPTY, status: "requested" })}><span className="num">{list.summary.waiting}</span> waiting to be confirmed</button><button type="button" className={quick} onClick={() => set({ ...EMPTY, date: list.today })}><span className="num">{list.summary.today}</span> today</button></div>
      <div role="search" aria-label="Bookings" className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-[2fr_1fr_1.2fr_1fr]">
        <label className="col-span-2 md:col-span-1"><span className="mb-1 block text-base font-bold">Name, phone or request ID</span><input type="text" inputMode="search" autoComplete="off" maxLength={80} value={filter.q} onChange={(e) => set({ q: e.target.value })} className={field} /></label>
        <label><span className="mb-1 block text-base font-bold">Date</span><input type="date" value={filter.date} onChange={(e) => set({ date: e.target.value })} className={field} /></label>
        <label><span className="mb-1 block text-base font-bold">Status</span><select value={filter.status} onChange={(e) => set({ status: e.target.value as Filter["status"] })} className={field}><option value="">All</option>{Object.entries(statusLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label className="max-md:col-span-2"><span className="mb-1 block text-base font-bold">Dentist</span><select value={filter.dentist} onChange={(e) => set({ dentist: e.target.value })} className={field}><option value="">All dentists</option>{site.dentists.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
      </div>
      <div className="mt-4 flex min-h-11 items-center justify-between gap-3"><p role="status" className="text-base text-muted-foreground">{loading ? "Finding bookings" : `${list.matches} ${list.matches === 1 ? "booking" : "bookings"}, newest first`}</p>{active && <Button variant="link" size="sm" className="px-0" onClick={() => set(EMPTY)}>Clear filters</Button>}</div>
      {problem && <div role="alert" className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-destructive bg-destructive-tint p-3"><p>{problem} The list below may be out of date.</p><Button size="sm" variant="outline" onClick={retry}>Try again</Button></div>}
      {list.rows.length ? (
        <ul className="overflow-hidden rounded-lg border bg-surface">{list.rows.map((a) => (
          <li key={a.id} className="border-t first:border-t-0"><Link prefetch={false} href={`/admin/bookings/${a.id}`} className="grid gap-x-5 gap-y-1 px-4 py-3 hover:bg-tint md:grid-cols-[11.5rem_1.1fr_1.1fr_12.5rem] md:items-center">
            <span className="num flex items-center justify-between gap-2 font-bold"><span>{formatDay(a.start)}, {formatTime(a.start)}</span><span className="md:hidden"><StatusTag status={a.status} /></span></span>
            <span className="leading-snug"><strong className="block">{a.name}</strong><span className="num text-base text-muted-foreground">{a.publicId}{a.under18 && ", under 18"}</span></span>
            <span className="text-base leading-snug">{a.treatment}<span className="block text-muted-foreground">{a.dentist}</span>{a.urgent && <span className="md:hidden"><UrgentTag /></span>}</span>
            <span className="flex justify-end gap-2 max-md:hidden">{a.urgent && <UrgentTag />}<StatusTag status={a.status} /></span>
          </Link></li>
        ))}</ul>
      ) : <div className="rounded-lg border-2 border-dashed border-border p-6"><p><strong>{active ? "No bookings match." : "No bookings yet."}</strong> {active ? "Change or clear the filters." : "New requests appear here by themselves."}</p></div>}
      {list.rows.length < list.matches && <Button variant="outline" className="mt-4" onClick={() => change({ limit: Math.min(500, filter.limit + 50) })}>Show 50 more</Button>}
    </div>
  );
}
