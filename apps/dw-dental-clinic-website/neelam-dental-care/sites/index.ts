import { brand } from "./brand.ts";
import type { SiteConfig } from "./types.ts";

export { brand };

/** This app serves one clinic. The list form keeps every database query tied to a clinic's id. */
export const sites: SiteConfig[] = [brand];
export const siteById = (id: string): SiteConfig | undefined => sites.find((s) => s.id === id);
