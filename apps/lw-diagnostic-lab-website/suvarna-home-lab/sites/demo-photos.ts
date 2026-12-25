import type { SiteConfig } from "./types.ts";

/** Public domain examples. Sources are in public/images/CREDITS.md. Swap them for the lab's own photos. */
const tubes = { src: "/images/tubes.jpg", alt: "Labelled blood sample tubes with lavender, red and gold caps in a rack", width: 1024, height: 683 };
const collection = { src: "/images/collection.jpg", alt: "Gloved hands taking a blood sample from a person's arm", width: 724, height: 640 };
const check = { src: "/images/microscope-hand.jpg", alt: "A hand adjusting a laboratory microscope", width: 1024, height: 683 };
const microscope = { src: "/images/microscope-blue.jpg", alt: "Microscope lenses above a lit glass slide", width: 1024, height: 683 };

export const demoPhotos = (hero: "tubes" | "microscope" | "collection"): SiteConfig["photos"] => ({
  hero: { tubes, microscope, collection }[hero], collection, sorting: tubes, checking: check, about: hero === "microscope" ? tubes : microscope,
});
