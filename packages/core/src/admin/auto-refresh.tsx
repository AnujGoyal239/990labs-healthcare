"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

/** Keeps a page up to date every 15 seconds while someone is looking at it. */
export function AutoRefresh({ fresh, noun = "booking" }: { fresh?: number; noun?: string }) {
  const router = useRouter();
  const before = useRef(fresh);
  useEffect(() => {
    const go = () => { if (!document.hidden) router.refresh(); };
    const timer = setInterval(go, 15_000);
    document.addEventListener("visibilitychange", go);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", go); };
  }, [router]);
  useEffect(() => {
    const more = (fresh ?? 0) - (before.current ?? 0);
    before.current = fresh;
    if (more > 0) toast(more === 1 ? `1 new ${noun}` : `${more} new ${noun}s`);
  }, [fresh, noun]);
  return null;
}
