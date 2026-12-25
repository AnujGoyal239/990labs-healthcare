import { catalogue, testIds, tubes } from "../../sites/catalogue";
import type { CategoryId, SiteConfig, TubeId } from "../../sites/types";

export interface TestView {
  id: string; name: string; short: string; aliases: string[]; category: CategoryId; tube: TubeId;
  /** Paise */
  price: number; reportTime: string; homeAllowed: boolean;
}
export interface PackageView { id: string; name: string; summary: string; tests: string[]; price: number }

/** The part of the config that the browser needs. */
export interface SiteView {
  id: string; name: string; shortName: string; city: string; phone: string | null; whatsapp: string | null;
  areas: { name: string; pin: string }[]; fee: number; tests: TestView[]; packages: PackageView[]; popular: string[]; address: string[];
}

export function viewOf(s: SiteConfig): SiteView {
  return {
    id: s.id, name: s.name, shortName: s.shortName, city: s.city, phone: s.phone, whatsapp: s.whatsapp, areas: s.areas,
    address: s.address, fee: Math.round(s.collectionFee * 100), popular: s.popular,
    tests: testIds.map((id) => {
      const { name, short, aliases, category, tube, reportTime, homeAllowed } = catalogue[id];
      return { id, name, short, aliases, category, tube, reportTime, homeAllowed, price: Math.round(s.prices[id] * 100) };
    }),
    packages: s.packages.map((p) => ({ ...p, price: Math.round(p.price * 100) })),
  };
}

export const tubeOrder = Object.keys(tubes) as TubeId[];
