"use client";
import { createContext, useContext } from "react";
import { PageFrame } from "@990labs/core/site/frame";
import type { SiteView } from "@/lib/site-view";

const Ctx = createContext<SiteView | null>(null);
export const useSite = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("SiteProvider is missing");
  return v;
};
export const SiteProvider = ({ view, children }: { view: SiteView; children: React.ReactNode }) => <Ctx.Provider value={view}><PageFrame>{children}</PageFrame></Ctx.Provider>;
