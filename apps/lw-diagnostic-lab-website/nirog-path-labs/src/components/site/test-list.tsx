"use client";
import { Check, Plus, Search, X } from "lucide-react";
import * as m from "motion/react-m";
import Link from "next/link";
import { useDeferredValue, useEffect, useId, useState } from "react";
import { categories, tubes } from "../../../sites/catalogue";
import type { CategoryId } from "../../../sites/types";
import { countContainers, countTests, sameItem, searchTests } from "@/lib/cart";
import { rupees } from "@990labs/core/lib/money";
import type { PackageView, TestView } from "@/lib/site-view";
import { cn } from "cn";
import { buttonVariants } from "@990labs/core/ui/button";
import { inputClass } from "@990labs/core/ui/input";
import { ContactLink } from "./contact";
import { useCart, useSite } from "./provider";
import { CategoryArt } from "./category-art";
import { TubeMark } from "./tube";

function Toggle({ on, included, name, onClick }: { on: boolean; included?: string; name: string; onClick: () => void }) {
  if (included)
    return <span className="flex min-h-11 w-24 items-center justify-center text-center text-[0.9375rem] leading-tight text-muted-foreground">In your package</span>;
  return (
    <button
      type="button" aria-pressed={on} onClick={onClick}
      className={cn(
        "flex min-h-11 w-24 shrink-0 items-center justify-center gap-1 rounded-md text-base font-bold transition-[background-color,transform] duration-150 active:scale-[0.96]",
        on ? "bg-primary text-primary-foreground" : "bg-tint-strong text-foreground hover:bg-[color-mix(in_oklch,var(--tint-strong),var(--text)_12%)]",
      )}
    >
      <m.span key={String(on)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} className="inline-flex">
        {on ? <Check aria-hidden className="size-5" /> : <Plus aria-hidden className="size-5" />}
      </m.span>
      <span>{on ? "Added" : "Add"}<span className="sr-only"> {name}</span></span>
    </button>
  );
}

export function TestRow({ test, linked = false }: { test: TestView; linked?: boolean }) {
  const site = useSite();
  const { items, add, remove } = useCart();
  const item = { type: "test" as const, id: test.id };
  const on = items.some((i) => sameItem(i, item));
  const included = site.packages.find((p) => p.tests.includes(test.id) && items.some((i) => i.type === "package" && i.id === p.id))?.name;
  return (
    <li className="flex items-center gap-3 border-b py-3 last:border-b-0">
      <TubeMark id={test.tube} />
      <div className="min-w-0 flex-1">
        <p className="leading-snug font-bold">{linked ? <Link prefetch={false} href={`/tests/${test.id}`} className="inline-block py-1 underline decoration-border decoration-2 underline-offset-4 hover:decoration-foreground">{test.name}</Link> : test.name}</p>
        <p className="text-base leading-snug text-muted-foreground">
          <span className="num font-bold text-foreground">{rupees(test.price)}</span>
          <span className="ml-2 inline-block">{test.homeAllowed ? `Report ${test.reportTime.toLowerCase()}` : "At the lab only"}</span>
        </p>
      </div>
      <Toggle on={on} included={included} name={test.name} onClick={() => (on ? remove(item) : add(item))} />
    </li>
  );
}

export function PackageRow({ pack }: { pack: PackageView }) {
  const site = useSite();
  const { items, add, remove } = useCart();
  const item = { type: "package" as const, id: pack.id };
  const on = items.some((i) => sameItem(i, item));
  const tests = site.tests.filter((t) => pack.tests.includes(t.id));
  const separate = tests.reduce((n, t) => n + t.price, 0);
  const perTube = Object.fromEntries(tests.map((t) => [t.tube, 1]));
  const marks = (Object.keys(tubes) as (keyof typeof tubes)[]).filter((t) => perTube[t]);
  return (
    <li className="flex flex-col gap-3 border-b py-5 first:pt-0 last:border-b-0">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-xl leading-tight font-bold">{pack.name}</h3>
          <p className="mt-0.5 text-muted-foreground">{pack.summary}</p>
        </div>
        <p className="num shrink-0 text-right text-2xl leading-tight font-bold">{rupees(pack.price)}</p>
      </div>
      <p>{tests.map((t) => t.short).join(", ")}</p>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span aria-hidden className="flex gap-1">{marks.map((t) => <TubeMark key={t} id={t} />)}</span>
          <p className="text-base leading-snug text-muted-foreground">{countContainers(perTube)}<br />{rupees(separate - pack.price)} less than separately</p>
        </div>
        <Toggle on={on} name={pack.name} onClick={() => (on ? remove(item) : add(item))} />
      </div>
    </li>
  );
}

function CategoryFilter({ value, onChange }: { value: CategoryId | null; onChange: (c: CategoryId | null) => void }) {
  const all: [CategoryId | null, string][] = [[null, "All"], ...(Object.entries(categories) as [CategoryId, string][])];
  return (
    <div role="group" aria-label="Type of test" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
      {all.map(([id, label]) => (
        <button
          key={label} type="button" aria-pressed={value === id} onClick={() => onChange(id)}
          className={cn("flex min-h-11 shrink-0 items-center gap-2 rounded-full pr-4 pl-2 text-base font-bold transition-colors duration-150", !id && "pl-4", value === id ? "bg-foreground text-background" : "bg-tint text-foreground hover:bg-tint-strong")}
        >{id && <CategoryArt id={id} className="size-8" />}{label}</button>
      ))}
    </div>
  );
}

/** Search plus a price list. Shows popular tests, or every test with filters. */
export function TestFinder({ all = false, linked = false, listTitle = "Popular tests", searchClass }: { all?: boolean; linked?: boolean; listTitle?: string; searchClass?: string }) {
  const site = useSite();
  const id = useId();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<CategoryId | null>(null);
  // The home page tiles open this list with a type already chosen.
  useEffect(() => {
    const type = new URLSearchParams(window.location.search).get("type");
    if (all && type && Object.hasOwn(categories, type)) setCat(type as CategoryId);
  }, [all]);
  const q = useDeferredValue(query).trim();
  const found = q ? searchTests(site, q) : all ? site.tests : site.popular.flatMap((p) => site.tests.find((t) => t.id === p) ?? []);
  const shown = cat ? found.filter((t) => t.category === cat) : found;

  return (
    <div className="flex flex-col gap-3">
      <div role="search" className={searchClass}>
        <label htmlFor={id} className="mb-1.5 block font-bold">Find a test</label>
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
          <input
            id={id} type="text" inputMode="search" enterKeyHint="search" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Try sugar, thyroid or CBC" className={cn(inputClass, "pr-12 pl-11")}
          />
          {query && (
            <button type="button" aria-label="Clear search" onClick={() => { setQuery(""); document.getElementById(id)?.focus(); }} className="absolute top-1/2 right-1 flex size-11 -translate-y-1/2 items-center justify-center rounded-md text-foreground"><X aria-hidden className="size-5" /></button>
          )}
        </div>
      </div>
      {all && <CategoryFilter value={cat} onChange={setCat} />}
      <p role="status" className="sr-only">{q || cat ? `${countTests(shown.length)} found` : ""}</p>
      {shown.length ? (
        <section aria-label={q ? "Search results" : listTitle}>
          {!all && <h2 className="font-bold text-muted-foreground">{q ? `Results for "${q}"` : listTitle}</h2>}
          <ul>{shown.map((t) => <TestRow key={t.id} test={t} linked={linked} />)}</ul>
        </section>
      ) : (
        <div className="flex flex-col items-start gap-3 rounded-lg border-2 border-dashed border-border p-5">
          <p><strong>{q ? `No test found for "${q}".` : "No tests of this type."}</strong><br />Check the spelling, or ask the lab if they do this test.</p>
          <ContactLink kind="whatsapp" text={`Hello ${site.name}, do you do this test: ${q}?`} className={buttonVariants({ variant: "outline" })}>Ask on WhatsApp</ContactLink>
        </div>
      )}
    </div>
  );
}
