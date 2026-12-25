"use client";
import { useState } from "react";
import { searchTests } from "@/lib/cart";
import { rupees } from "@990labs/core/lib/money";
import { TubeMark } from "@/components/site/tube";
import { useSite } from "@/components/site/provider";
import { inputClass } from "@990labs/core/ui/input";
import { Empty } from "@990labs/core/admin/parts";

export function PriceLookup({ facts }: { facts: Record<string, { sample: string; preparation: string }> }) {
  const site = useSite();
  const [q, setQ] = useState("");
  const tests = q.trim() ? searchTests(site, q) : site.tests;
  return (
    <>
      <label className="block max-w-lg"><span className="mb-1 block font-bold">Find a test</span><input type="text" inputMode="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} placeholder='Try "sugar" or "CBC"' className={inputClass} /></label>
      <p role="status" className="my-3 text-base text-muted-foreground">{tests.length === 1 ? "1 test" : `${tests.length} tests`}. Home collection adds {rupees(site.fee)}.</p>
      {tests.length ? (
        <ul className="grid gap-x-8 rounded-lg border bg-surface px-4 xl:grid-cols-2">{tests.map((t) => (
          <li key={t.id} className="flex gap-3 border-b py-4"><TubeMark id={t.tube} />
            <div className="min-w-0 flex-1"><div className="flex justify-between gap-4"><h2 className="font-sans leading-snug font-bold">{t.name}</h2><span className="num text-xl leading-none font-bold">{rupees(t.price)}</span></div>
              <p className="mt-1 text-base leading-snug">{facts[t.id]?.preparation}</p>
              <p className="mt-1 text-base leading-snug text-muted-foreground">{facts[t.id]?.sample}. Report {t.reportTime.toLowerCase()}. {t.homeAllowed ? "Home or lab." : "Lab only."}</p></div>
          </li>
        ))}</ul>
      ) : <Empty title="No test matches.">Try another name, such as &quot;thyroid&quot;.</Empty>}
      {!q.trim() && <><h2 className="mt-8 mb-3 text-xl font-bold">Packages</h2>
        <ul className="grid gap-3 md:grid-cols-2">{site.packages.map((p) => <li key={p.id} className="rounded-lg bg-tint-strong p-4"><div className="flex justify-between gap-4"><h3 className="font-sans font-bold">{p.name}</h3><span className="num text-xl leading-none font-bold">{rupees(p.price)}</span></div><p className="mt-1 text-base leading-snug">{p.tests.map((id) => site.tests.find((t) => t.id === id)!.short).join(", ")}</p></li>)}</ul></>}
      <p className="mt-6 text-base text-muted-foreground">Prices come from the lab&apos;s settings file, so they are changed there and not on this page.</p>
    </>
  );
}
