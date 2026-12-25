import { Bricolage_Grotesque, Figtree, Lexend } from "next/font/google";
import type { FontKey } from "../../sites/types";

/* next/font needs each font written out here. Only the chosen brand's heading font is downloaded. */
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--f-head", display: "swap", preload: false });
const lexend = Lexend({ subsets: ["latin"], variable: "--f-lexend", display: "swap", preload: false });
const figtree = Figtree({ subsets: ["latin"], variable: "--f-body", display: "swap" });

export const fonts: Record<FontKey, { className: string; vars: Record<string, string> }> = {
  bricolage: { className: `${bricolage.variable} ${figtree.variable}`, vars: { "--font-body": "var(--f-body)", "--font-head": "var(--f-head)", "--radius": "0.75rem" } },
  lexend: { className: `${lexend.variable} ${figtree.variable}`, vars: { "--font-body": "var(--f-body)", "--font-head": "var(--f-lexend)", "--radius": "0.375rem" } },
  figtree: { className: figtree.variable, vars: { "--font-body": "var(--f-body)", "--font-head": "var(--f-body)", "--radius": "0.5rem" } },
};
