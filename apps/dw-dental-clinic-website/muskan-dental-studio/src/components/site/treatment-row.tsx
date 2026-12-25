import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { treatments, type TreatmentId } from "../../../sites/treatments";
import type { SiteConfig } from "../../../sites/types";
import { priceText } from "@/lib/site-view";
import { ToothArt } from "./tooth-art";

export function TreatmentRow({ id, site }: { id: TreatmentId; site: SiteConfig }) {
  const t = treatments[id];
  const price = priceText(site.treatments[id].price);
  return (
    <li><Link href={`/treatments/${id}`} className="group flex items-center gap-3 rounded-2xl bg-surface p-3 text-foreground md:gap-5 md:p-4">
      <span className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-gum md:size-24"><ToothArt id={id} className="size-16 transition-transform duration-200 group-hover:-translate-y-1 md:size-20" /></span>
      <span className="min-w-0 flex-1"><strong className="block text-lg leading-tight">{t.name}</strong><span className="block text-base leading-snug text-muted-foreground">{t.clinical}</span>{price && <span className="num mt-1 block text-base font-bold text-brand-text">{price}</span>}</span>
      <ChevronRight aria-hidden className="size-5 shrink-0" />
    </Link></li>
  );
}
