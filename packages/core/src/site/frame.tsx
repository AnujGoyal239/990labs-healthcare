"use client";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import { Toaster } from "sonner";

/** Movement settings and short messages, used once around every page. */
export function PageFrame({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.2, ease: [0.2, 0.7, 0.3, 1] }}>
        {children}
        <Toaster position="top-center" toastOptions={{ style: { background: "var(--text)", color: "var(--surface)", border: 0, borderRadius: "var(--radius)", fontFamily: "inherit", fontSize: "1rem" } }} />
      </MotionConfig>
    </LazyMotion>
  );
}
