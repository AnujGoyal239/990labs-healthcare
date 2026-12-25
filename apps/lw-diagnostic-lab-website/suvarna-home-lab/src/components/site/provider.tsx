"use client";
import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import { Toaster, toast } from "sonner";
import type { CartItem } from "@/lib/booking-schema";
import { addItem, sameItem, summarise } from "@/lib/cart";
import type { SiteView } from "@/lib/site-view";

export type Place = "home" | "lab" | null;
interface Cart { items: CartItem[]; mode: Place; pin: string; slotId: string | null }
const EMPTY: Cart = { items: [], mode: null, pin: "", slotId: null };

const Ctx = createContext<SiteView | null>(null);
export const useSite = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("SiteProvider is missing");
  return v;
};

/* Chosen tests stay in this browser tab only. Patient details are never stored. */
const listeners = new Set<() => void>();
const cache = new Map<string, Cart>();
const keyOf = (site: string) => `lw-cart-${site}`;

function read(site: string): Cart {
  let c = cache.get(site);
  if (!c) {
    try { c = { ...EMPTY, ...JSON.parse(sessionStorage.getItem(keyOf(site)) ?? "{}") } as Cart; } catch { c = EMPTY; }
    cache.set(site, c);
  }
  return c;
}
function write(site: string, next: Cart) {
  cache.set(site, next);
  try { sessionStorage.setItem(keyOf(site), JSON.stringify(next)); } catch { /* Private mode: keep it in memory. */ }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));

export function useCart() {
  const view = useSite();
  const cart = useSyncExternalStore(subscribe, () => read(view.id), () => EMPTY);
  const patch = useCallback((p: Partial<Cart>) => write(view.id, { ...read(view.id), ...p }), [view.id]);
  const add = useCallback((item: CartItem) => {
    const r = addItem(view, read(view.id).items, item);
    patch({ items: r.items });
    if (r.covered) toast(`Already in your ${r.covered} package`);
    if (r.replaced.length) toast(`${r.replaced.map((t) => t.short).join(", ")} removed. Your package includes ${r.replaced.length === 1 ? "it" : "them"}.`);
  }, [view, patch]);
  const remove = useCallback((item: CartItem) => patch({ items: read(view.id).items.filter((i) => !sameItem(i, item)) }), [view.id, patch]);
  const clear = useCallback(() => write(view.id, EMPTY), [view.id]);
  const sum = useMemo(() => summarise(view, cart.items, cart.mode), [view, cart.items, cart.mode]);
  return { ...cart, ...sum, add, remove, patch, clear };
}

export function SiteProvider({ view, children }: { view: SiteView; children: React.ReactNode }) {
  return (
    <Ctx.Provider value={view}>
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user" transition={{ duration: 0.2, ease: [0.2, 0.7, 0.3, 1] }}>
          {children}
          <Toaster position="top-center" toastOptions={{ style: { background: "var(--text)", color: "var(--surface)", border: 0, borderRadius: "var(--radius)", fontFamily: "inherit", fontSize: "1rem" } }} />
        </MotionConfig>
      </LazyMotion>
    </Ctx.Provider>
  );
}
