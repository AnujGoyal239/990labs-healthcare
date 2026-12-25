import { contrast, type Theme } from "@990labs/core/lib/theme";
import type { SiteConfig } from "../../sites/types.ts";

/** The dental look's own colours: gums, a cool rest colour, and the deep colour behind the teeth. */
export function accents(c: SiteConfig["colours"], t: Theme) {
  const readable = (v: string | undefined, back: string) => (v && contrast(t.text, v) >= 7 ? v : back);
  // The brand colour sits behind the teeth when white text reads well on it. Pale brands use the dark text colour.
  const deep = contrast("#ffffff", t.brand) >= 7 ? t.brand : t.text;
  return { gum: readable(c.gum, t.tintStrong), mint: readable(c.mint, t.tint), deep, onDeep: "#ffffff" };
}
