"use client";
import * as m from "motion/react-m";
import { tubes } from "../../../sites/catalogue";
import type { TubeId } from "../../../sites/types";
import { cn } from "@/lib/utils";

/** One collection tube, or the urine cup. It fills when a chosen test needs it. */
export function Tube({ id, count, className }: { id: TubeId; count: number; className?: string }) {
  const { cap } = tubes[id];
  const cup = id === "cup";
  return (
    <m.span aria-hidden key={`${id}-${count}`} initial={count ? { y: -10 } : false} animate={{ y: 0 }} transition={{ type: "spring", stiffness: 500, damping: 18 }} className={cn("relative flex h-full flex-col items-center", cup ? "w-12" : "w-9", className)}>
      <span
        className={cn("relative z-10 w-full shrink-0 rounded-t-[5px] rounded-b-[3px]", cup ? "mt-auto h-3.5" : "h-7")}
        style={{ background: `repeating-linear-gradient(90deg, ${cap} 0 4px, color-mix(in srgb, ${cap}, #000 16%) 4px 5px)` }}
      />
      <span
        className={cn(
          "relative -mt-px w-[80%] overflow-hidden border-2 border-t-0 bg-surface",
          cup ? "h-[46%] w-[88%] rounded-b-lg" : "flex-1 rounded-b-full",
        )}
        style={{ borderColor: "color-mix(in srgb, var(--text) 38%, var(--surface))" }}
      >
        <m.span
          initial={count === 1 ? { scaleY: 0 } : false}
          animate={{ scaleY: count ? 1 : 0 }}
          transition={{ duration: 0.3, ease: [0.2, 0.7, 0.3, 1] }}
          className="absolute inset-x-0 bottom-0 block h-[78%] origin-bottom"
          style={{ background: `color-mix(in srgb, ${cap} 78%, var(--surface))` }}
        />
      </span>
    </m.span>
  );
}

/** A small tube used beside test names. The colour is always explained in words too. */
export function TubeMark({ id }: { id: TubeId }) {
  const { cap, name } = tubes[id];
  return (
    <span className="inline-flex shrink-0">
      <span aria-hidden className="flex w-3.5 flex-col items-center">
        <span className="h-2.5 w-full rounded-t-[3px]" style={{ background: cap }} />
        <span className={cn("w-[78%] border-[1.5px] border-t-0 border-foreground/45 bg-surface", id === "cup" ? "h-3 rounded-b-[3px]" : "h-5 rounded-b-full")} />
      </span>
      <span className="sr-only">{name}</span>
    </span>
  );
}
