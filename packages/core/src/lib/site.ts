export type Hours = { open: string; close: string } | null;
/** Sunday first. */
export type WeekHours = [Hours, Hours, Hours, Hours, Hours, Hours, Hours];

export interface Photo { src: string; alt: string; width: number; height: number }

/** The settings that every product's website has. Each app adds its own. */
export interface BaseSite {
  id: string;
  /** Demo sites are hidden from search engines and show the 990labs label. */
  demo: boolean;
  /** The live web address, such as "www.example.com", for the sitemap and search engines. null for a demo. */
  domain: string | null;
  name: string;
  /** Leave as null to get a text logo made from the business name. */
  logo: Photo | null;
}
