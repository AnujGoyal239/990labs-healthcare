"use client";
import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { tubes } from "../../../sites/catalogue";
import { countContainers, sameItem } from "@/lib/cart";
import { rupees } from "@990labs/core/lib/money";
import { tubeOrder, type PackageView } from "@/lib/site-view";
import { cn } from "cn";
import { useCart, useSite } from "./provider";
import { Tube } from "./tube";

/** The largest package leads. The others sit beside it. */
export function PackagePanels({ detail = false }: { detail?: boolean }) {
  const { packages } = useSite();
  const [lead, ...rest] = [...packages].sort((a, b) => b.tests.length - a.tests.length);
  return (
    <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
      {lead && <Panel pack={lead} lead detail={detail} />}
      <div className="grid gap-4">{rest.map((p) => <Panel key={p.id} pack={p} detail={detail} />)}</div>
    </div>
  );
}

function Panel({ pack, lead = false, detail = false }: { pack: PackageView; lead?: boolean; detail?: boolean }) {
  const site = useSite();
  const { items, add, remove } = useCart();
  const item = { type: "package" as const, id: pack.id };
  const on = items.some((i) => sameItem(i, item));
  const tests = site.tests.filter((t) => pack.tests.includes(t.id));
  const used = tubeOrder.filter((id) => tests.some((t) => t.tube === id));
  const saving = tests.reduce((n, t) => n + t.price, 0) - pack.price;
  const Name = detail ? "h2" : "h3";
  return (
    <article className={cn("relative flex overflow-hidden rounded-xl", lead ? "min-h-[26rem] flex-col justify-between bg-primary p-5 text-primary-foreground md:p-8" : "items-stretch bg-tint")}>
      <div className={cn("relative z-10 flex flex-col items-start", lead ? "" : "flex-1 p-4 md:p-5")}>
        <Name className={cn("font-display leading-tight font-bold", lead ? "text-3xl md:text-4xl" : "text-xl")}>{pack.name}</Name>
        <p className={cn("mt-1", lead ? "max-w-md text-lg" : "text-base")}>{lead && !detail ? tests.map((t) => t.short).join(", ") : pack.summary}</p>
        {detail && (
          <ul className="mt-1 flex flex-wrap gap-x-4">
            {tests.map((t) => <li key={t.id}><Link prefetch={false} href={`/tests/${t.id}`} className="inline-flex min-h-11 items-center font-medium underline decoration-1 underline-offset-4 hover:decoration-2">{t.short}</Link></li>)}
          </ul>
        )}
        <p className={cn("num mt-3 font-bold", lead ? "text-4xl" : "text-2xl")}>{rupees(pack.price)}<span className="mt-0.5 block text-base leading-snug font-medium">{rupees(saving)} less than separately</span></p>
        <button
          type="button" aria-pressed={on} onClick={() => (on ? remove(item) : add(item))}
          className={cn("mt-4 flex min-h-12 items-center gap-2 rounded-md px-5 font-bold transition-[background-color,transform] duration-150 active:scale-[0.97]", lead ? "bg-surface text-foreground hover:bg-tint" : on ? "bg-primary text-primary-foreground" : "bg-surface text-foreground hover:bg-tint-strong")}
        >{on ? <Check aria-hidden className="size-5" /> : <Plus aria-hidden className="size-5" />}<span>{on ? "Added" : "Add"}<span className={lead ? "" : "sr-only"}> {pack.name}</span></span></button>
      </div>
      {lead ? (
        <div className="mt-8 flex items-end justify-between gap-4">
          <p className="max-w-28 pb-1 leading-snug md:max-w-none">Needs {countContainers(Object.fromEntries(used.map((t) => [t, 1])))}</p>
          <div aria-hidden className="-mb-14 flex h-44 gap-3.5 md:h-52 md:gap-5">{used.map((t) => <Tube key={t} id={t} count={1} />)}</div>
        </div>
      ) : (
        <div className="flex w-28 items-end justify-center gap-1.5 bg-tint-strong px-2 md:w-36">
          <span className="sr-only">Needs {used.map((t) => tubes[t].name).join(", ")}</span>
          <span aria-hidden className="-mb-6 flex h-28 gap-1.5">{used.map((t) => <Tube key={t} id={t} count={1} className={t === "cup" ? "w-8" : "w-6"} />)}</span>
        </div>
      )}
    </article>
  );
}
