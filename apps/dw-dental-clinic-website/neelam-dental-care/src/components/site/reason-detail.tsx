import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "cn";
import { buttonVariants } from "@990labs/core/ui/button";
import type { Look } from "@/lib/smile";
import { priceText } from "@/lib/site-view";
import { useSite } from "./provider";

/** What the clinic can do for the chosen reason, in words, with the way to book it. */
export function ReasonDetail({ look, className }: { look: Look; className?: string }) {
  const site = useSite();
  const group = site.groups.find((g) => g.id === look);
  if (!group) return <p>Not sure what you need? A dental check-up is a good place to start.</p>;
  const list = site.treatments.filter((t) => t.group === look);
  return (
    <div className={cn("rounded-xl bg-surface p-4 text-left text-foreground md:p-6", className)}>
      <h2 className="text-xl font-bold">{group.name}</h2><p className="mt-1">{group.line}</p>
      {group.id === "pain" && <p className="mt-3 rounded-lg bg-destructive-tint p-3 font-medium">{site.urgent.emergency}</p>}
      <ul className="mt-3 border-t">{list.map((t) => <li key={t.id} className="border-b"><Link href={`/treatments/${t.id}`} className="flex min-h-14 items-center justify-between gap-3 py-2 hover:text-brand-text"><span className="leading-tight"><strong className="block">{t.name}</strong><span className="text-base text-muted-foreground">{priceText(t.price) ?? t.clinical}</span></span><ChevronRight aria-hidden className="size-5 shrink-0" /></Link></li>)}</ul>
      <Link href={group.id === "pain" ? "/book?urgent=1" : `/book?treatment=${list.length === 1 ? list[0]!.id : "consultation"}`} className={buttonVariants({ className: "mt-4 max-md:w-full" })}>{group.id === "pain" ? "Book an urgent check-up" : list.length === 1 ? `Book: ${list[0]!.name.toLowerCase()}` : "Not sure? Book a check-up"}</Link>
    </div>
  );
}
