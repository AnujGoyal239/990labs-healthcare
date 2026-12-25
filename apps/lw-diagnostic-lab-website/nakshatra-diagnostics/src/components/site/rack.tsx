"use client";
import { useEffect, useState } from "react";
import { tubes } from "../../../sites/catalogue";
import { tubeOrder } from "@/lib/site-view";
import { countContainers, countTests } from "@/lib/cart";
import { cn } from "@/lib/utils";
import { useCart, useSite } from "./provider";
import { Tube } from "./tube";

let opened = false;

/** The lab's rack. Each chosen test goes into the tube it needs. */
export function Rack({ compact = false, open = false }: { compact?: boolean; open?: boolean }) {
  const site = useSite();
  const { perTube, tests } = useCart();
  // The opening movement plays on the first visit only, not when coming back to the page.
  const [play] = useState(() => open && !opened);
  useEffect(() => { if (open) opened = true; }, [open]);

  return (
    <figure className="w-full">
      <div className="relative">
        <div className={cn("relative grid grid-cols-5 justify-items-center px-3", compact ? "h-28" : "h-40 md:h-52")}>
          {tubeOrder.map((id, i) => (
            <div key={id} className={cn("relative h-full", play && "settle")} style={{ "--i": i, "--lean": i % 2 ? "-4deg" : "4deg" } as React.CSSProperties}>
              <Tube id={id} count={perTube[id] ?? 0} className={compact ? undefined : "md:scale-x-110"} />
            </div>
          ))}
        </div>
        {/* The front rail covers the lower part of the tubes, as on a real rack. */}
        <div className={cn("absolute inset-x-0 flex items-center justify-center rounded-md bg-primary px-3 text-primary-foreground", compact ? "bottom-3 h-9" : "bottom-5 h-12 md:h-14")}>
          <span className={cn("truncate font-display font-bold", compact ? "text-base" : "text-lg md:text-xl")}>{site.name}</span>
        </div>
      </div>
      <div aria-hidden className="h-2.5 rounded-b-md bg-primary/85" />
      {!compact && (
        <ul className="mt-2 grid grid-cols-5 px-1 text-center text-sm leading-tight md:text-base">
          {tubeOrder.map((id) => (
            <li key={id} className={cn(perTube[id] ? "font-bold text-foreground" : "text-muted-foreground")}>
              {tubes[id].use}
              <span className="sr-only">: {tubes[id].name}, {perTube[id] ? countTests(perTube[id]) : "not needed yet"}</span>
            </li>
          ))}
        </ul>
      )}
      <figcaption className="sr-only">{tests.length ? `Your tests need ${countContainers(perTube)}.` : "The tubes this lab uses."}</figcaption>
    </figure>
  );
}
