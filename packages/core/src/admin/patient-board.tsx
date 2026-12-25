"use client";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatDay } from "../lib/time";
import { Button } from "../ui/button";
import { FieldError } from "../ui/field";
import { inputClass } from "../ui/input";
import { send } from "./api";
import { Empty } from "./parts";

/** `detail` sits under the name. `aside` is a short fact shown on computers. */
export interface PersonRow { id: string; name: string; detail: string; visits: number; last: string; aside: string }
export interface PersonList { matches: number; returning: number; rows: PersonRow[] }

export function PatientBoard({ first, noun }: { first: PersonList; noun: string }) {
  const [list, setList] = useState(first);
  const [ask, setAsk] = useState({ q: "", limit: 50 });
  const [problem, setProblem] = useState<string | null>(null);
  const call = useRef(0);
  useEffect(() => {
    if (!ask.q && ask.limit === 50 && !call.current) return;
    const n = ++call.current;
    const t = setTimeout(async () => {
      const r = await send<PersonList>("/api/admin/patients", ask);
      if (n !== call.current) return;
      if (r.ok) { setList(r.data); setProblem(null); } else setProblem(r.message);
    }, 250);
    return () => clearTimeout(t);
  }, [ask]);
  return (
    <>
      <label className="block max-w-lg"><span className="mb-1 block font-bold">Name or phone</span><input type="text" inputMode="search" autoComplete="off" maxLength={80} value={ask.q} onChange={(e) => setAsk({ q: e.target.value, limit: 50 })} className={inputClass} /></label>
      <p role="status" className="my-3 text-base text-muted-foreground">{list.matches === 1 ? "1 patient" : `${list.matches} patients`}, {list.returning} with more than one {noun}</p>
      {problem && <FieldError id="patients-error">{problem}</FieldError>}
      {list.rows.length ? (
        <ul className="overflow-hidden rounded-lg border bg-surface">{list.rows.map((p) => (
          <li key={p.id} className="border-t first:border-t-0"><Link prefetch={false} href={`/admin/patients/${p.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 px-4 py-3 hover:bg-tint md:grid-cols-[1.5fr_1.4fr_1fr_auto]">
            <span className="min-w-0 leading-snug"><strong className="block">{p.name}</strong><span className="num text-base text-muted-foreground">{p.detail}</span></span>
            <span className="num text-base max-md:col-start-1 max-md:row-start-2">{p.visits} {noun}{p.visits === 1 ? "" : "s"}<span className="md:block"><span className="md:hidden">, </span>latest visit {formatDay(p.last)}</span></span>
            <span className="num text-right font-bold max-md:hidden">{p.aside}</span>
            <ChevronRight aria-hidden className="size-5 text-muted-foreground max-md:col-start-2 max-md:row-span-2 max-md:row-start-1" />
          </Link></li>
        ))}</ul>
      ) : <Empty title="No patients match.">Check the spelling, or search by phone number.</Empty>}
      {list.rows.length < list.matches && <Button variant="outline" className="mt-4" onClick={() => setAsk((a) => ({ ...a, limit: Math.min(500, a.limit + 50) }))}>Show 50 more</Button>}
    </>
  );
}
