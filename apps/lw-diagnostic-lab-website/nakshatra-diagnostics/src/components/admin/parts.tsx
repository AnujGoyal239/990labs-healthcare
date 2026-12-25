import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHead({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div><h1 className="heading">{title}</h1>{children && <p className="mt-1.5 text-muted-foreground">{children}</p>}</div>
      {action}
    </div>
  );
}

export function Panel({ id, title, action, children }: { id?: string; title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} aria-label={title} className="min-w-0 scroll-mt-4 rounded-lg border bg-surface px-4 py-4 md:px-5">
      <div className="mb-2 flex min-h-11 items-center justify-between gap-3"><h2 className="text-xl font-bold">{title}</h2>{action}</div>
      {children}
    </section>
  );
}

export function Stat({ icon: Icon, label, value, href, strong = false }: { icon: LucideIcon; label: string; value: string | number; href?: string; strong?: boolean }) {
  const cls = cn("flex h-full flex-col gap-2 rounded-lg p-4", strong ? "bg-primary text-primary-foreground" : "bg-tint-strong", href && (strong ? "hover:bg-primary-hover" : "hover:bg-[color-mix(in_oklch,var(--tint-strong),var(--text)_10%)]"));
  const inside = <><span className="flex items-start justify-between gap-2 leading-tight font-medium">{label}<Icon aria-hidden className="size-5 shrink-0" /></span><span className="num mt-auto text-3xl leading-none font-bold">{value}</span></>;
  return <li>{href ? <Link href={href} className={cls}>{inside}</Link> : <div className={cls}>{inside}</div>}</li>;
}

export const Empty = ({ title, children }: { title: string; children: React.ReactNode }) => <p className="rounded-md bg-tint p-4"><strong>{title}</strong> {children}</p>;
