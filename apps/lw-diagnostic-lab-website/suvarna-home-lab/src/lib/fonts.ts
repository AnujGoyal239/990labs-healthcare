import { Anek_Latin, Baloo_2, Hind } from "next/font/google";
import type { FontKey } from "../../sites/types";

/* next/font needs each font written out here. Only the chosen brand's font is downloaded. */
const anek = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--f-anek", display: "swap", preload: false });
const hind = Hind({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--f-hind", display: "swap", preload: false });
const baloo = Baloo_2({ subsets: ["latin"], variable: "--f-baloo", display: "swap", preload: false });

export const fonts: Record<FontKey, { className: string; vars: Record<string, string> }> = {
  anek: { className: anek.variable, vars: { "--font-body": "var(--f-anek)", "--font-head": "var(--f-anek)", "--head-width": "112%", "--radius": "0.5rem" } },
  hind: { className: hind.variable, vars: { "--font-body": "var(--f-hind)", "--font-head": "var(--f-hind)", "--radius": "0.1875rem" } },
  baloo: { className: `${baloo.variable} ${hind.variable}`, vars: { "--font-body": "var(--f-hind)", "--font-head": "var(--f-baloo)", "--radius": "0.875rem" } },
};
