"use client";
import * as m from "motion/react-m";
import Image from "next/image";
import { useState } from "react";
import type { Photo } from "../../../sites/types";
import { cn } from "@/lib/utils";
import { ReportArt } from "./place-art";

export interface JourneyStep { title: string; text: string; photo: Photo | null }

/** Tap a step to see what happens to the sample. */
export function Journey({ steps }: { steps: JourneyStep[] }) {
  const [at, setAt] = useState(0);
  return (
    <div className="grid gap-5 md:grid-cols-[1.25fr_1fr] md:items-stretch md:gap-12">
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-tint md:aspect-auto md:min-h-[27rem]">
        {steps.map((s, i) => (
          <m.div key={s.title} aria-hidden={i !== at} initial={false} animate={{ opacity: i === at ? 1 : 0, scale: i === at ? 1 : 1.04 }} transition={{ duration: 0.3 }} className="absolute inset-0">
            {s.photo ? <Image src={s.photo.src} alt={s.photo.alt} fill sizes="(min-width: 768px) 620px, 100vw" className="object-cover" /> : <div className="flex h-full items-end justify-center bg-tint-strong"><ReportArt className="h-[88%]" /></div>}
          </m.div>
        ))}
      </div>
      <ol className="flex flex-col justify-center gap-1">
        {steps.map((s, i) => (
          <li key={s.title}>
            <button type="button" aria-expanded={i === at} onClick={() => setAt(i)} className={cn("flex w-full gap-4 rounded-xl p-3 text-left transition-colors duration-200 md:p-4", i === at ? "bg-tint" : "hover:bg-tint")}>
              <span aria-hidden className={cn("num flex size-10 shrink-0 items-center justify-center rounded-full font-bold transition-colors duration-200", i === at ? "bg-primary text-primary-foreground" : "bg-tint-strong")}>{i + 1}</span>
              <span className="pt-1.5"><strong className="block text-xl leading-tight">{s.title}</strong><span className={cn("mt-1 text-muted-foreground", i === at ? "block" : "hidden")}>{s.text}</span></span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
