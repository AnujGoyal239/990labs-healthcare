import { cn } from "cn";
import type { HomeLayout } from "../../../sites/types";
import { H, W, focusTooth, gumPath, teeth, toothPath, wirePath, type Look } from "@/lib/smile";

const ENAMEL = "#fffaf2";
/** The colour each tooth starts at before whitening. Warm, never alarming. */
const tea = ["#f3e2bd", "#f6e8c9", "#f1dfb7", "#f5e6c5", "#f8ebd0"];

/**
 * The clinic's smile line. It is a drawing of what each kind of visit does,
 * so it is always beside words that say the same thing.
 */
export function Smile({ look = "none", className, still = false }: { look?: Look; className?: string; still?: boolean }) {
  const focus = focusTooth[look];
  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} className={cn("smile h-full w-auto shrink-0 overflow-visible", className)} data-look={look}>
      {teeth.map((t) => {
        const crooked = look === "straighten" ? 0 : [2, -3, 0, 4, 0, 0, -3, 0, 3, -2][t.i]!;
        const small = look === "children";
        const missing = look === "replace" && t.i === focus;
        return (
          <g key={t.i} transform={`translate(${t.x.toFixed(1)} ${t.y.toFixed(1)}) rotate(${t.turn.toFixed(1)})`}>
            <g className={still ? undefined : "tooth-in"} style={{ "--i": t.from } as React.CSSProperties}>
              {missing && (
                <g key="post" className="tooth-in" style={{ "--i": 0 } as React.CSSProperties}>
                  <path d={`M-9 4 h18 l-3 44 h-12z`} fill="#b9c3c9" />
                  {[12, 21, 30, 39].map((y) => <path key={y} d={`M-10 ${y} l20 -4`} stroke="#7d8a92" strokeWidth="2.5" />)}
                </g>
              )}
              <g className="move" style={{ transform: `rotate(${crooked}deg) scale(${small ? (t.i % 9 === 0 ? 0.62 : 0.76) : 1}) translateY(${missing ? 46 : 0}px)` }}>
                <path d={toothPath(t.w, t.h)} fill={look === "cosmetic" ? "#ffffff" : ENAMEL} stroke="#e3cdbb" strokeWidth="1.5" />
                <path className="move" d={toothPath(t.w, t.h)} fill={tea[t.i % 5]} style={{ opacity: look === "cosmetic" ? 0 : look === "none" ? 0.55 : 0.3 }} />
                <path d={`M${-t.w * 0.27} ${t.h * 0.28} Q${-t.w * 0.33} ${t.h * 0.52} ${-t.w * 0.28} ${t.h * 0.74}`} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
                <path className="move" d={`M${t.w * 0.1} ${t.h * 0.99} l-7 ${-t.h * 0.2} l11 ${-t.h * 0.13} l-6 ${-t.h * 0.16}`} fill="none" stroke="var(--brand-text)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: look === "pain" && t.i === focus ? 1 : 0 }} />
                <g className="move" style={{ opacity: look === "straighten" ? 1 : 0 }}><rect x="-9" y={t.h * 0.48 - 9} width="18" height="18" rx="4" fill="#d5dde1" stroke="#7d8a92" strokeWidth="2" /></g>
              </g>
            </g>
          </g>
        );
      })}
      <path className={cn("wire", look === "straighten" && "on")} pathLength={1} d={wirePath} fill="none" stroke="#7d8a92" strokeWidth="3.5" strokeLinejoin="round" />
      <path d={gumPath} fill="var(--gum)" />
      <g className="move" style={{ opacity: look === "routine" || look === "cosmetic" ? 1 : 0 }} fill="var(--mint)">
        {[[250, 176], [468, 196], [548, 138], [186, 128]].map(([x, y], i) => <path key={i} d={`M${x} ${y! - 15} q2.5 12.5 15 15 q-12.5 2.5 -15 15 q-2.5 -12.5 -15 -15 q12.5 -2.5 15 -15z`} />)}
      </g>
      {look === "pain" && <circle key="ring" className="tooth-in" style={{ "--i": 0 } as React.CSSProperties} cx={teeth[6]!.x} cy={teeth[6]!.y + 58} r="66" fill="none" stroke="var(--mint)" strokeWidth="5" strokeDasharray="10 9" />}
    </svg>
  );
}

/** The band under a coloured page heading. Only the "smile" look has teeth there. */
export const HeadingEdge = ({ home, ...p }: { home: HomeLayout; look?: Look; still?: boolean; className?: string }) => home === "smile" ? <SmileBand {...p} /> : <div className="h-2 bg-deep" />;

/** The same teeth across the full width. They stay in the middle, and the gum line runs to both edges. */
export function SmileBand({ look, still, className }: { look?: Look; still?: boolean; className?: string }) {
  return <div className={cn("flex justify-center overflow-hidden bg-deep", className)}><Smile look={look} still={still} /></div>;
}
