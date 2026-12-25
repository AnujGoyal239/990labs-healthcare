import Link from "next/link";
import { cn } from "@/lib/utils";

const words = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;

function AsTable({ head, rows }: { head: [string, string]; rows: [string, number][] }) {
  return (
    <details className="mt-2">
      <summary className="inline-flex min-h-11 cursor-pointer items-center text-base font-medium text-brand-text underline underline-offset-4">Show as a table</summary>
      <table className="w-full text-base"><thead><tr className="border-b text-left"><th scope="col" className="py-1.5">{head[0]}</th><th scope="col" className="py-1.5 text-right">{head[1]}</th></tr></thead>
        <tbody>{rows.map(([k, n]) => <tr key={k} className="border-b"><th scope="row" className="py-1.5 text-left font-normal">{k}</th><td className="num py-1.5 text-right">{n}</td></tr>)}</tbody></table>
    </details>
  );
}

export interface Point { label: string; full: string; n: number; href?: string }

/** One colour, because each chart shows one thing. Few columns carry numbers. Many columns show them on touch or hover. */
export function ColumnChart({ data, unit, tall = false }: { data: Point[]; unit: string; tall?: boolean }) {
  const top = Math.max(1, ...data.map((d) => d.n));
  const few = data.length <= 14;
  const every = data.length <= 10 ? 1 : Math.ceil(data.length / 5);
  return (
    <div>
      <div role={data.some((d) => d.href) ? undefined : "img"} aria-label={data.some((d) => d.href) ? undefined : `Column chart. Highest: ${words(top, unit)}. The table below has every number.`} className={cn("flex items-end gap-0.5 border-b-2 border-input", tall ? "h-52" : "h-36")}>
        {data.map((d, i) => {
          const inside = <>
            {few && <span className="num text-base leading-6 font-bold">{d.n}</span>}
            <span className="block w-full max-w-9 rounded-t bg-brand-text group-hover:opacity-80" style={{ height: d.n ? `${(d.n / top) * (few ? 80 : 88)}%` : 0 }} />
            <span className={cn("num pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-md bg-foreground px-2.5 py-1.5 text-base whitespace-nowrap text-background group-hover:block group-focus-visible:block", i < data.length / 3 ? "left-0" : i > (data.length * 2) / 3 ? "right-0" : "left-1/2 -translate-x-1/2")}>{d.full}: {words(d.n, unit)}</span>
          </>;
          const cls = "group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end";
          return d.href ? <Link key={i} href={d.href} aria-label={`${d.full}: ${words(d.n, unit)}`} className={cls}>{inside}</Link> : <span key={i} className={cls}>{inside}</span>;
        })}
      </div>
      <div aria-hidden className="flex gap-0.5 pt-1.5 text-sm text-muted-foreground">
        {data.map((d, i) => <span key={i} className="relative h-5 min-w-0 flex-1">{(data.length - 1 - i) % every === 0 && <span className={cn("num absolute whitespace-nowrap", i === data.length - 1 && every > 1 ? "right-0" : "left-1/2 -translate-x-1/2")}>{d.label}</span>}</span>)}
      </div>
      <AsTable head={["When", `Number of ${unit}s`]} rows={data.map((d) => [d.full, d.n])} />
    </div>
  );
}

/** Long names need room, so these bars run sideways and carry their numbers. */
export function BarList({ data, unit }: { data: { name: string; n: number }[]; unit: string }) {
  const top = Math.max(1, ...data.map((d) => d.n));
  return (
    <ul className="flex flex-col gap-3 pb-1">{data.map((d) => (
      <li key={d.name}>
        <span className="flex items-baseline justify-between gap-3 text-base"><span className="leading-snug">{d.name}</span><span className="num font-bold">{d.n}<span className="sr-only"> {unit}{d.n === 1 ? "" : "s"}</span></span></span>
        <span aria-hidden className="mt-1 block h-2.5 rounded-r bg-tint"><span className="block h-full rounded-r bg-brand-text" style={{ width: `${(d.n / top) * 100}%` }} /></span>
      </li>
    ))}</ul>
  );
}
