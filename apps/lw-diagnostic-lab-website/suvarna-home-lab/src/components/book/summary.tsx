"use client";
import { X } from "lucide-react";
import { countContainers, countTests } from "@/lib/cart";
import { rupees } from "@990labs/core/lib/money";
import { useCart } from "@/components/site/provider";
import { Rack } from "@/components/site/rack";
import { Total } from "@/components/site/total";

export function PriceLines({ editable = false }: { editable?: boolean }) {
  const { lines, fee, total, mode, remove } = useCart();
  return (
    <div>
      <ul>
        {lines.map((l) => (
          <li key={l.type + l.id} className="flex min-h-12 items-center gap-2 border-b">
            <span className="flex-1 py-1.5 leading-snug">{l.name}</span>
            <span className="num font-bold">{rupees(l.price)}</span>
            {editable && <button type="button" aria-label={`Remove ${l.name}`} onClick={() => remove({ type: l.type, id: l.id })} className="-mr-3 flex size-11 items-center justify-center rounded-md hover:bg-tint"><X aria-hidden className="size-5" /></button>}
          </li>
        ))}
        {mode === "home" && fee > 0 && <li className="flex min-h-12 items-center justify-between gap-2 border-b"><span>Home collection</span><span className={`num font-bold ${editable ? "mr-10" : ""}`}>{rupees(fee)}</span></li>}
      </ul>
      <p className="flex items-baseline justify-between pt-3 text-xl font-bold"><span>Total</span><Total paise={total} className={`text-2xl ${editable ? "mr-10" : ""}`} /></p>
      <p className="mt-1 text-base text-muted-foreground">Pay at collection or at the lab.{mode === null && " Home collection adds a small fee."}</p>
    </div>
  );
}

export function Summary() {
  const { tests, perTube, lines } = useCart();
  return (
    <div className="flex flex-col gap-4">
      <Rack compact />
      {lines.length ? (
        <><p><strong>{countTests(tests.length)}</strong>, {countContainers(perTube)}</p><PriceLines editable /></>
      ) : <p className="text-muted-foreground">Your tests and total will show here.</p>}
    </div>
  );
}
