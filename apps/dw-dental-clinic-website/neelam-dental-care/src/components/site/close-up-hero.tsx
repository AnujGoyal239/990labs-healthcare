"use client";
import { useState } from "react";
import { cn } from "cn";
import type { GroupId, TreatmentId } from "../../../sites/treatments";
import type { Look } from "@/lib/smile";
import { useSite } from "./provider";
import { ReasonDetail } from "./reason-detail";
import { ToothArt } from "./tooth-art";

/** The drawing that stands for each reason. */
const art: Record<GroupId, TreatmentId> = { pain: "root-canal", routine: "cleaning", straighten: "braces", replace: "implant", cosmetic: "whitening", children: "children" };

/** The close-up: one large tooth shows what the chosen kind of visit does. */
export function CloseUpHero({ title }: { title: string }) {
  const site = useSite();
  const [look, setLook] = useState<Look>("none");
  return (
    <section className="wrap grid gap-x-12 gap-y-5 pt-6 pb-10 md:grid-cols-[1.1fr_1fr] md:pt-12 md:pb-16">
      <div className="md:self-end"><h1 className="title">{title}</h1><p className="mt-3 max-w-xl text-lg leading-snug">{site.name} is in {site.city}. Tap a reason to see what can be done, then ask for a time.</p></div>
      <div aria-hidden className="relative flex h-52 items-center justify-center overflow-hidden rounded-3xl bg-gum md:row-span-2 md:h-[32rem]">
        <span className="absolute inset-x-0 bottom-0 h-[38%] rounded-t-[50%_40%] bg-deep" />
        <ToothArt key={look} id={look === "none" ? "consultation" : art[look]} className="close-up relative h-[88%] md:h-[72%]" />
      </div>
      <div>
        <div role="group" aria-label="Reason for your visit" className="grid grid-cols-2 gap-2">
          {site.groups.map((g) => (
            <button key={g.id} type="button" aria-pressed={look === g.id} aria-controls="reason" onClick={() => setLook(look === g.id ? "none" : g.id)}
              className={cn("flex min-h-16 items-center gap-2 rounded-lg py-1.5 pr-2 pl-1.5 text-left text-[1.0625rem] leading-tight font-bold transition-[background-color,transform] duration-150 active:scale-[0.98] md:gap-3 md:pl-2", look === g.id ? "bg-deep text-on-deep" : "bg-mint hover:bg-gum")}>
              <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-gum md:size-14"><ToothArt id={art[g.id]} className="size-10 md:size-12" /></span>{g.ask}
            </button>
          ))}
        </div>
        <div id="reason" aria-live="polite" className="mt-4"><ReasonDetail look={look} className="border" /></div>
      </div>
    </section>
  );
}
