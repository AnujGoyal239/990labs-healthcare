"use client";
import * as m from "motion/react-m";
import { rupees } from "@990labs/core/lib/money";

/** The new total drops into place so the change is noticed. */
export function Total({ paise, className }: { paise: number; className?: string }) {
  return (
    <span className={`num inline-block ${className ?? ""}`}>
      <m.span key={paise} initial={{ y: -5 }} animate={{ y: 0 }} transition={{ duration: 0.18 }} className="inline-block">{rupees(paise)}</m.span>
    </span>
  );
}
