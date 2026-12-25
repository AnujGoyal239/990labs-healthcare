"use client";
import * as m from "motion/react-m";
import { useEffect } from "react";
import { catalogue, type TestId } from "../../../sites/catalogue";
import { useCart, useSite } from "@/components/site/provider";
import { Tube } from "@/components/site/tube";
import { tubeOrder } from "@/lib/site-view";

/** Empties the chosen tests after a saved booking, so the next booking starts fresh. */
export function ClearCart() {
  const { clear } = useCart();
  useEffect(() => {
    clear();
    window.history.replaceState(window.history.state, "", window.location.pathname);
  }, [clear]);
  return null;
}

/** Only the tubes this booking needs, set into the lab's rack. */
export function DoneRack({ ids }: { ids: TestId[] }) {
  const site = useSite();
  const used = tubeOrder.filter((t) => ids.some((id) => catalogue[id].tube === t));
  return (
    <div aria-hidden>
      <div className="relative">
        <div className="flex h-28 items-stretch justify-center gap-7">
          {used.map((t, i) => <div key={t} className="settle" style={{ "--i": i } as React.CSSProperties}><Tube id={t} count={1} /></div>)}
        </div>
        <m.div initial={{ scaleX: 0.9 }} animate={{ scaleX: 1 }} transition={{ duration: 0.3 }} className="absolute inset-x-0 bottom-3 flex h-9 items-center justify-center rounded-md bg-primary px-3 font-display font-bold text-primary-foreground">{site.name}</m.div>
      </div>
      <div className="h-2.5 rounded-b-md bg-primary/85" />
    </div>
  );
}
