"use client";
import { Copy } from "lucide-react";
import * as m from "motion/react-m";
import { useEffect } from "react";
import { toast } from "sonner";
import { catalogue, type TestId } from "../../../sites/catalogue";
import { Button } from "@/components/ui/button";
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

export function CopyLink() {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + window.location.pathname);
      toast("Link copied. Use it to check your booking later.");
    } catch {
      toast("Copying is blocked here. Save this page as a bookmark instead.");
    }
  };
  return <Button onClick={copy}><Copy aria-hidden />Copy the link to this page</Button>;
}
