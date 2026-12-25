import { TriangleAlert } from "lucide-react";
import { cn } from "cn";
import { buttonVariants } from "@990labs/core/ui/button";
import type { SiteConfig } from "../../../sites/types";
import { ContactLink } from "./contact";

/** Emergency advice comes first, because it matters most. */
export function UrgentHelp({ urgent, phone, className }: { urgent: SiteConfig["urgent"]; phone: string | null; className?: string }) {
  return (
    <section aria-label="Urgent help" className={cn("rounded-xl border-2 border-foreground bg-surface p-4 md:p-5", className)}>
      <p className="flex items-start gap-3 font-bold"><TriangleAlert aria-hidden className="mt-0.5 size-6 shrink-0 text-destructive" />{urgent.emergency}</p>
      <p className="mt-3">{urgent.call}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <ContactLink kind="call" className={buttonVariants({ size: "sm" })}>Call the clinic now</ContactLink>
        <span className="num font-bold">{phone ? `+91 ${phone}` : "The clinic's phone number shows here"}</span>
      </div>
      {!urgent.approved && <p className="mt-3 text-base text-muted-foreground">Draft wording. The clinic&apos;s dentist must approve it before patients use this website.</p>}
    </section>
  );
}
