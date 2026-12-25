import type { BaseSite, Photo, WeekHours } from "@990labs/core/lib/site";
import type { TestId } from "./catalogue.ts";

export type { Hours, Photo } from "@990labs/core/lib/site";

/** Standard cap colours used on lab collection tubes. These never change with the brand. */
export type TubeId = "lavender" | "grey" | "gold" | "blue" | "cup";

export type CategoryId = "blood" | "diabetes" | "thyroid" | "liver" | "kidney" | "vitamins" | "urine";

export type FontKey = "anek" | "hind" | "baloo";
export type HeroLayout = "rack" | "prices" | "slots";

export interface PackageConfig {
  id: string;
  name: string;
  summary: string;
  tests: TestId[];
  /** Price in rupees. Stored in the database as paise. */
  price: number;
}

export interface SlotRule {
  /** Start of each slot, 24-hour "HH:MM", India time. */
  starts: string[];
  minutes: number;
  /** How many bookings fit in one slot. */
  capacity: number;
  /** Days open: 0 is Sunday, 6 is Saturday. */
  days: number[];
}

/** Everything needed to rebrand the site for one lab. Edit only this file per brand. */
export interface SiteConfig extends BaseSite {
  /** Short name used where space is tight, and in booking IDs. */
  shortName: string;
  bookingPrefix: string;
  tagline: string;
  colours: {
    brand: string;
    /** Optional. Generated from the brand colour when left out. */
    background?: string;
    text?: string;
    border?: string;
  };
  font: FontKey;
  hero: HeroLayout;
  city: string;
  areas: { name: string; pin: string }[];
  /** null shows a "demo number" message instead of calling a stranger. Format: 10 digits. */
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string[];
  mapUrl: string | null;
  /** Opening hours by day, Sunday first. null means closed. */
  hours: WeekHours;
  social: { label: string; url: string }[];
  /** Leave a photo as null and the page still looks finished without it. */
  photos: { hero: Photo | null; collection: Photo | null; sorting: Photo | null; checking: Photo | null; about: Photo | null };
  about: { story: string[]; team: { name: string; role: string }[]; registration: string };
  /** Rupees added once per home collection. */
  collectionFee: number;
  slots: { home: SlotRule; lab: SlotRule };
  /** How long before a slot starts that booking closes, in minutes. */
  bookingLeadMinutes: number;
  prices: Record<TestId, number>;
  popular: TestId[];
  packages: PackageConfig[];
}
