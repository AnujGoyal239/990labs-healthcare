"use client";
import { useState } from "react";
import { cn } from "cn";
import type { Look } from "@/lib/smile";
import { useSite } from "./provider";
import { ReasonDetail } from "./reason-detail";
import { SmileBand } from "./smile";

/** The smile line: choose a reason, and the teeth show what that kind of visit does. */
export function SmileHero({ title }: { title: string }) {
  const site = useSite();
  const [look, setLook] = useState<Look>("none");
  return (
    <section>
      <div className="bg-gum pt-7 md:pt-12">
        <div className="wrap pb-3 md:pb-0 md:text-center">
          <h1 className="title mx-auto max-w-[15em]">{title}</h1>
          <p className="mx-auto mt-3 max-w-xl text-lg leading-snug">{site.name} is in {site.city}. Tap a reason to see what can be done, then ask for a time.</p>
        </div>
      </div>
      <SmileBand look={look} className="h-[12.5rem] md:h-[19rem]" />
      <div className="bg-deep text-on-deep">
        <div className="wrap pt-1 pb-8 md:pb-12">
          <div role="group" aria-label="Reason for your visit" className="mx-auto grid max-w-4xl grid-cols-2 gap-2 md:grid-cols-3">
            {site.groups.map((g) => (
              <button key={g.id} type="button" aria-pressed={look === g.id} aria-controls="reason" onClick={() => setLook(look === g.id ? "none" : g.id)}
                className={cn("min-h-14 rounded-xl px-3 py-2 text-left text-[1.0625rem] leading-tight font-bold transition-[background-color,transform] duration-150 active:scale-[0.98] focus-visible:outline-on-deep md:text-center", look === g.id ? "bg-gum text-foreground" : "bg-[color-mix(in_oklch,var(--deep),white_14%)] hover:bg-[color-mix(in_oklch,var(--deep),white_22%)]")}>{g.ask}</button>
            ))}
          </div>
          <div id="reason" aria-live="polite" className="mx-auto mt-4 max-w-4xl md:text-center">
            <ReasonDetail look={look} />
          </div>
        </div>
      </div>
    </section>
  );
}
