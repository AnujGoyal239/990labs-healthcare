import type { BaseSite, Photo, WeekHours } from "@990labs/core/lib/site";
import type { TreatmentId } from "./treatments.ts";

export type FontKey = "bricolage" | "figtree" | "lexend";
/** The home page's opening and order. "smile": a row of teeth. "close-up": one large tooth, dentists first. */
export type HomeLayout = "smile" | "close-up";

/** null shows no price at all. */
export type Price = { kind: "from"; rupees: number } | { kind: "consult" } | null;

export interface WorkDay {
  /** 24-hour "HH:MM", India time. */
  start: string;
  end: string;
  breaks: { start: string; end: string }[];
}

export interface Dentist {
  id: string;
  name: string;
  /** Only what the clinic has supplied and confirmed. null shows "Supplied by the clinic". */
  qualification: string | null;
  registration: string | null;
  languages: string[];
  /** One plain sentence about the work this dentist does here. */
  work: string;
  treats: TreatmentId[] | "all";
  /** Working days, Sunday first. null is a day off. */
  week: [WorkDay | null, WorkDay | null, WorkDay | null, WorkDay | null, WorkDay | null, WorkDay | null, WorkDay | null];
  /** Whole days away, "YYYY-MM-DD", first and last day included. */
  leave: { from: string; to: string }[];
  photo: Photo | null;
}

/** Everything needed to rebrand the website for one clinic. */
export interface SiteConfig extends BaseSite {
  shortName: string;
  bookingPrefix: string;
  tagline: string;
  colours: {
    brand: string;
    /** Optional. Generated from the brand colour when left out, or when text on them would be hard to read. */
    gum?: string;
    mint?: string;
    background?: string;
    text?: string;
    border?: string;
  };
  font: FontKey;
  home: HomeLayout;
  city: string;
  /** null shows a "demo only" message instead of calling a stranger. Format: 10 digits. */
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string[];
  parking: string;
  mapUrl: string | null;
  hours: WeekHours;
  social: { label: string; url: string }[];
  /** null shows a drawing until the clinic has its own photos. */
  photos: { room: Photo | null; reception: Photo | null; hygiene: Photo | null };
  clinic: { story: string[]; facilities: string[]; accessibility: string[]; hygiene: string[] };
  urgent: {
    /** true once the clinic's dentist has checked the wording below. */
    approved: boolean;
    call: string;
    emergency: string;
  };
  dentists: Dentist[];
  /** Appointment start times are offered at this interval. */
  slotStep: 15 | 30;
  daysShown: number;
  /** How long before a start time online requests close. */
  leadMinutes: number;
  /** Minutes in the chair, and what the website says about price. */
  treatments: Record<TreatmentId, { minutes: number; price: Price }>;
}
