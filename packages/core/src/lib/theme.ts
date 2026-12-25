/** Builds every interface colour from one brand colour and keeps text readable. */

type Rgb = [number, number, number];

export function hexToRgb(hex: string): Rgb {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) throw new Error(`Colour must look like #0a5c4c, got "${hex}"`);
  const n = parseInt(m[1]!, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (rgb: Rgb) =>
  "#" + rgb.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("");
const lin = (c: number) => (c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const gam = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.max(c, 0) ** (1 / 2.4) - 0.055);

export function contrast(a: string, b: string): number {
  const lum = (h: string) => {
    const [r, g, bl] = hexToRgb(h).map(lin) as Rgb;
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

interface Lch { l: number; c: number; h: number }

function toLch(hex: string): Lch {
  const [r, g, b] = hexToRgb(hex).map(lin) as Rgb;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { l: L, c: Math.hypot(A, B), h: Math.atan2(B, A) };
}

function lchToLinear({ l: L, c, h }: Lch): Rgb {
  const A = c * Math.cos(h);
  const B = c * Math.sin(h);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** Reduces colourfulness until the colour can be shown on a screen. */
function lchToHex(v: Lch): string {
  let c = v.c;
  let rgb = lchToLinear({ ...v, c });
  while (c > 0 && rgb.some((x) => x < -0.0005 || x > 1.0005)) {
    c = Math.max(0, c - 0.004);
    rgb = lchToLinear({ ...v, c });
  }
  return toHex(rgb.map(gam) as Rgb);
}

/** Moves a colour darker, or lighter, until it reaches a contrast target on every background. */
function until(from: Lch, on: string[], target: number, dir: -1 | 1): string {
  for (let l = from.l; l >= 0 && l <= 1; l += dir * 0.01) {
    const hex = lchToHex({ ...from, l });
    if (on.every((bg) => contrast(hex, bg) >= target)) return hex;
  }
  return dir < 0 ? "#000000" : "#ffffff";
}

export interface Theme {
  brand: string; brandHover: string; onBrand: string; brandText: string; tint: string; tintStrong: string;
  background: string; surface: string; text: string; muted: string; border: string; control: string; focus: string;
}

export function buildTheme(colours: { brand: string; background?: string; text?: string; border?: string }): Theme {
  const brand = toHex(hexToRgb(colours.brand));
  const b = toLch(brand);
  const tone = (l: number, c: number) => lchToHex({ l, c: Math.min(c, b.c), h: b.h });

  const surface = "#ffffff";
  const background = colours.background ?? tone(0.982, 0.006);
  const tint = tone(0.955, 0.03);
  const tintStrong = tone(0.905, 0.06);
  const light = [surface, background, tint, tintStrong];

  const text = colours.text && light.every((x) => contrast(colours.text!, x) >= 7) ? colours.text : until({ l: 0.26, c: Math.min(0.035, b.c), h: b.h }, light, 7, -1);
  const onBrand = contrast("#ffffff", brand) >= 4.5 ? "#ffffff" : contrast(text, brand) >= 4.5 ? text : "#000000";
  // Hover always moves away from the label colour, so contrast only improves.
  const brandHover = lchToHex({ ...b, l: Math.min(1, Math.max(0, b.l + (onBrand === "#ffffff" ? -0.06 : 0.05))) });

  return {
    brand, brandHover, onBrand,
    brandText: until(b, light, 4.5, -1),
    tint, tintStrong, background, surface, text,
    muted: until({ l: 0.5, c: Math.min(0.025, b.c), h: b.h }, light, 4.5, -1),
    border: colours.border ?? tone(0.86, 0.02),
    control: until({ l: 0.64, c: Math.min(0.03, b.c), h: b.h }, light, 3, -1),
    focus: until(b, light, 3, -1),
  };
}

export function themeVars(t: Theme): Record<string, string> {
  return Object.fromEntries(Object.entries(t).map(([k, v]) => ["--" + k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase()), v]));
}
