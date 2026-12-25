"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { rupees } from "@/lib/money";
import { statusLabel } from "@/lib/status";
import { formatDay, formatRange } from "@/lib/time";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/input";
import type { BookingList, Filter } from "@/server/admin";
import { send } from "./api";
import { StatusTag } from "./status-tag";

const EMPTY: Filter = { q: "", date: "", status: "", mode: "", limit: 50 };
const EVERY = 15_000;

export function BookingBoard({ first }: { first: BookingList }) {
  const [list, setList] = useState(first);
  const [filter, setFilter] = useState<Filter>(EMPTY);
  const [problem, setProblem] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const call = useRef(0);
  const fresh = useRef(first.summary.new);

  const load = useCallback(async (f: Filter) => {
    const n = ++call.current;
    const r = await send<BookingList>("/api/admin/bookings", f);
    if (n !== call.current) return; // A newer request already answered.
    setLoading(false);
    if (!r.ok) return setProblem(r.message);
    setProblem(null);
    setList(r.data);
    const more = r.data.summary.new - fresh.current;
    fresh.current = r.data.summary.new;
    if (more > 0) toast(more === 1 ? "1 new booking" : `${more} new bookings`);
  }, []);

  // Typing waits a moment. Then the list checks for new bookings every 15 seconds.
  useEffect(() => {
    const soon = setTimeout(() => void load(filter), 250);
    const timer = setInterval(() => { if (!document.hidden) void load(filter); }, EVERY);
    const back = () => { if (!document.hidden) void load(filter); };
    document.addEventListener("visibilitychange", back);
    return () => { clearTimeout(soon); clearInterval(timer); document.removeEventListener("visibilitychange", back); };
  }, [filter, load]);

  const set = (p: Partial<Filter>) => { setLoading(true); setFilter((f) => ({ ...f, limit: 50, ...p })); };
  const active = !!(filter.q || filter.date || filter.status || filter.mode);
  const cards: [string, number, Partial<Filter>][] = [
    ["New, to confirm", list.summary.new, { status: "new" }],
    ["Bookings today", list.summary.today, { date: list.today }],
    ["Home visits today", list.summary.home, { date: list.today, mode: "home" }],
  ];
  const field = cn(inputClass, "min-h-11 text-base");

  return (
    <div className="wrap pt-5 pb-14">
      <h1 className="sr-only">Bookings</h1>
      <ul className="grid grid-cols-3 overflow-hidden rounded-lg border bg-surface">
        {cards.map(([label, n, f]) => (
          <li key={label} className="border-l first:border-l-0">
            <button type="button" onClick={() => set({ ...EMPTY, ...f })} className="flex h-full w-full flex-col items-start px-3 py-3 text-left hover:bg-tint md:px-5">
              <span className="num text-3xl leading-none font-bold">{n}</span><span className="mt-1.5 text-base leading-tight">{label}</span>
            </button>
          </li>
        ))}
      </ul>

      <div role="search" aria-label="Bookings" className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <label className="col-span-2 md:col-span-1"><span className="mb-1 block text-base font-bold">Name, phone or booking ID</span><input type="text" inputMode="search" autoComplete="off" maxLength={80} value={filter.q} onChange={(e) => set({ q: e.target.value })} className={field} /></label>
        <label><span className="mb-1 block text-base font-bold">Date</span><input type="date" value={filter.date} onChange={(e) => set({ date: e.target.value })} className={field} /></label>
        <label><span className="mb-1 block text-base font-bold">Status</span>
          <select value={filter.status} onChange={(e) => set({ status: e.target.value as Filter["status"] })} className={field}><option value="">All</option>{Object.entries(statusLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label className="max-md:col-span-2"><span className="mb-1 block text-base font-bold">Collection</span>
          <select value={filter.mode} onChange={(e) => set({ mode: e.target.value as Filter["mode"] })} className={field}><option value="">Home and lab</option><option value="home">Home</option><option value="lab">Lab</option></select></label>
      </div>

      <div className="mt-4 flex min-h-11 items-center justify-between gap-3">
        <p role="status" className="text-base text-muted-foreground">{loading ? "Finding bookings" : `${list.matches} ${list.matches === 1 ? "booking" : "bookings"}, newest first`}</p>
        {active && <Button variant="link" size="sm" className="px-0" onClick={() => set(EMPTY)}>Clear filters</Button>}
      </div>
      {problem && <div role="alert" className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-destructive bg-destructive-tint p-3"><p>{problem} The list below may be out of date.</p><Button size="sm" variant="outline" onClick={() => load(filter)}>Try again</Button></div>}

      {list.rows.length ? (
        <ul className="border-t">
          {list.rows.map((b) => (
            <li key={b.id} className="border-b">
              <Link prefetch={false} href={`/admin/bookings/${b.id}`} className="grid gap-x-5 gap-y-1 py-3 hover:bg-tint md:grid-cols-[11rem_1fr_1.4fr_auto_9.5rem] md:items-center md:px-2">
                <span className="num flex items-center justify-between gap-2 font-bold md:block"><span>{formatDay(b.start)}<span className="font-medium md:block"><span className="md:hidden">, </span>{formatRange(b.start, b.end)}</span></span><span className="md:hidden"><StatusTag status={b.status} /></span></span>
                <span className="leading-snug"><strong className="block">{b.name}</strong><span className="num text-base text-muted-foreground">{b.publicId}</span></span>
                <span className="text-base leading-snug">{b.items}<span className="block text-muted-foreground">{b.mode === "home" ? `Home, ${b.pin}` : "Lab visit"}<span className="num md:hidden">, {rupees(b.total)}</span></span></span>
                <span className="num text-right font-bold max-md:hidden">{rupees(b.total)}</span>
                <span className="text-right max-md:hidden"><StatusTag status={b.status} /></span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-lg border-2 border-dashed border-border p-6"><p><strong>{active ? "No bookings match." : "No bookings yet."}</strong> {active ? "Change or clear the filters." : "New bookings appear here by themselves."}</p></div>
      )}
      {list.rows.length < list.matches && <Button variant="outline" className="mt-4" onClick={() => set({ limit: Math.min(500, filter.limit + 50) })}>Show 50 more</Button>}
    </div>
  );
}
