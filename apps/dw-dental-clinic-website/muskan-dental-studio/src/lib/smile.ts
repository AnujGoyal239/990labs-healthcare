import type { GroupId } from "../../sites/treatments";

/* The geometry of the smile line: ten upper teeth on a gentle curve. */

export type Look = GroupId | "none";
export const W = 760;
export const H = 250;

const widths = [74, 66, 64, 70, 84];
const heights = [104, 110, 122, 116, 134];
/** The gum line at a distance from the middle. The middle of a smile sits lowest. */
export const gumY = (x: number) => 84 - ((x - W / 2) / (W / 2)) ** 2 * 50;

export interface Tooth { i: number; x: number; y: number; w: number; h: number; turn: number; from: number }
export const teeth: Tooth[] = (() => {
  const right: Omit<Tooth, "i">[] = [];
  let x = W / 2;
  for (let k = 4; k >= 0; k--) {
    const w = widths[k]!;
    const mid = x + w / 2;
    right.push({ x: mid, y: gumY(mid), w: w - 3, h: heights[k]!, turn: -((mid - W / 2) / (W / 2)) * 9, from: 4 - k });
    x += w;
  }
  const left = right.map((t) => ({ ...t, x: W - t.x, turn: -t.turn })).reverse();
  return [...left, ...right].map((t, i) => ({ ...t, i }));
})();

export function toothPath(w: number, h: number): string {
  const p = (x: number, y: number) => `${(x * w).toFixed(1)} ${(y * h).toFixed(1)}`;
  return `M${p(-0.38, 0.1)} Q${p(0, -0.1)} ${p(0.38, 0.1)} C${p(0.48, 0.32)} ${p(0.51, 0.6)} ${p(0.48, 0.84)} Q${p(0.46, 1)} ${p(0.24, 1)} L${p(-0.24, 1)} Q${p(-0.46, 1)} ${p(-0.48, 0.84)} C${p(-0.51, 0.6)} ${p(-0.48, 0.32)} ${p(-0.38, 0.1)}Z`;
}

/** Runs through the middle of every tooth, for braces. */
export const wirePath = "M" + teeth.map((t) => `${t.x.toFixed(1)} ${(t.y + t.h * 0.48).toFixed(1)}`).join(" L");
export const gumPath = (() => {
  const pts = Array.from({ length: 21 }, (_, k) => { const x = (W / 20) * k; return `${x.toFixed(0)} ${(gumY(x) + 13).toFixed(1)}`; });
  // Past the last tooth the curve eases into a flat line, so wide screens show no corner.
  const y = gumY(0) + 13;
  return `M-1200 -60 L-1200 ${y - 26} L-220 ${y - 26} Q-100 ${y - 26} 0 ${y} L${pts.join(" L")} Q${W + 100} ${y - 26} ${W + 220} ${y - 26} L${W + 1200} ${y - 26} L${W + 1200} -60Z`;
})();
/** The tooth that each reason points at. */
export const focusTooth: Record<Look, number | null> = { none: null, pain: 6, routine: null, straighten: null, replace: 6, cosmetic: null, children: null };
