import { rupees } from "@990labs/core/lib/money";
import { groupIds, groups, treatmentIds, treatments } from "../../sites/treatments";
import type { Price, SiteConfig } from "../../sites/types";

/** What the browser needs to know. Keeps long page text and settings on the server. */
export const viewOf = (s: SiteConfig) => ({
  id: s.id, name: s.name, shortName: s.shortName, city: s.city, phone: s.phone, whatsapp: s.whatsapp, address: s.address, urgent: s.urgent, demo: s.demo,
  groups: groupIds.map((id) => ({ id, ...groups[id] })),
  treatments: treatmentIds.map((id) => ({ id, name: treatments[id].name, clinical: treatments[id].clinical, group: treatments[id].group, ...s.treatments[id] })),
  dentists: s.dentists.map((d) => ({ id: d.id, name: d.name, languages: d.languages, work: d.work, treats: d.treats === "all" ? treatmentIds : d.treats })),
});
export type SiteView = ReturnType<typeof viewOf>;

export const priceText = (p: Price) => (p === null ? null : p.kind === "consult" ? "Consultation required" : `Starting from ${rupees(p.rupees * 100)}`);
export const PRICE_NOTE = "This is a starting price. The final cost depends on the examination.";
export const bookPath = (q: { treatment?: string; dentist?: string }) => `/book?${new URLSearchParams(q as Record<string, string>)}`;
