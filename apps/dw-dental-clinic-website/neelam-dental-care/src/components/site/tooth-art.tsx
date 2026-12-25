import type { TreatmentId } from "../../../sites/treatments";
import { toothPath } from "@/lib/smile";

const crown = toothPath(58, 56);
/** A whole tooth, with roots, so that treatments under the gum can be shown. */
const whole = "M-27 -20 C-30 -38 -12 -42 0 -35 C12 -42 30 -38 27 -20 C25 -6 22 2 20 14 C18 30 15 42 10 42 C4 42 6 20 0 20 C-6 20 -4 42 -10 42 C-15 42 -18 30 -20 14 C-22 2 -25 -6 -27 -20Z";
const line = { fill: "none", stroke: "var(--brand-text)", strokeWidth: 4, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const steel = "#8d9aa2";

function Detail({ id }: { id: TreatmentId }) {
  switch (id) {
    case "consultation": return <><path d={whole} fill="#fff" /><circle cx="17" cy="9" r="20" fill="var(--mint)" stroke={steel} strokeWidth="5" /><path d="M31 24 L47 42" stroke={steel} strokeWidth="6" strokeLinecap="round" /></>;
    case "cleaning": return <><path d={whole} fill="#fff" /><g transform="rotate(-28)"><rect x="-44" y="-9" width="84" height="10" rx="5" fill="var(--brand)" /><path d="M-42 1 h30 v13 h-30z" fill="var(--mint)" stroke="var(--brand-text)" strokeWidth="2" /></g></>;
    case "filling": return <><path d={whole} fill="#fff" /><path d="M-14 -36 Q-15 -17 0 -16 Q15 -17 13 -36 Q5 -39 0 -35 Q-6 -40 -14 -36Z" fill="var(--brand)" /></>;
    case "root-canal": return <><path d={whole} fill="#fff" /><path d="M0 -19 C-8 -12 -11 8 -11 34 M0 -19 C8 -12 11 8 11 34" {...line} strokeWidth="6" /></>;
    case "extraction": return <><g transform="translate(0 -9)"><path d={whole} fill="#fff" /></g><path d="M-46 24 Q-30 15 -21 24 M21 24 Q30 15 46 24" {...line} /><path d="M38 -8 V-34 M30 -26 L38 -35 L46 -26" {...line} /></>;
    case "crown": return <><path d="M-17 2 H17 C16 24 14 42 9 42 C4 42 6 22 0 22 C-6 22 -4 42 -9 42 C-14 42 -16 24 -17 2Z" fill="#fff" /><path d="M-28 -6 C-31 -40 -12 -44 0 -37 C12 -44 31 -40 28 -6 Q0 3 -28 -6Z" fill="var(--brand)" /></>;
    case "implant": return <><g transform="translate(0 -44)"><path d={crown} fill="#fff" transform="scale(1 .75)" /></g><path d="M-9 4 H9 L5 42 H-5Z" fill={steel} />{[12, 20, 28, 36].map((y) => <path key={y} d={`M-10 ${y} L10 ${y - 4}`} stroke="var(--text)" strokeWidth="2.5" />)}</>;
    case "braces": return <>{[-31, 0, 31].map((x) => <g key={x} transform={`translate(${x} -26) scale(.52 .9)`}><path d={crown} fill="#fff" /></g>)}<path d="M-50 0 H50" stroke={steel} strokeWidth="4" />{[-31, 0, 31].map((x) => <rect key={x} x={x - 7} y="-7" width="14" height="14" rx="3" fill="var(--brand)" />)}</>;
    case "whitening": return <><path d={whole} fill="#f0dcae" /><clipPath id="half"><rect x="0" y="-50" width="50" height="100" /></clipPath><path d={whole} fill="#fff" clipPath="url(#half)" /><path d="M36 -40 q2 10 12 12 q-10 2 -12 12 q-2 -10 -12 -12 q10 -2 12 -12z" fill="var(--brand)" /></>;
    case "children": return <><g transform="scale(1.02)"><path d={whole} fill="#fff" /></g><circle cx="-10" cy="-14" r="3.5" fill="var(--text)" /><circle cx="10" cy="-14" r="3.5" fill="var(--text)" /><path d="M-9 -4 Q0 6 9 -4" {...line} stroke="var(--text)" strokeWidth="3.5" /></>;
  }
}

export const ToothArt = ({ id, className }: { id: TreatmentId; className?: string }) => <svg aria-hidden viewBox="-54 -52 108 104" className={className}><Detail id={id} /></svg>;
