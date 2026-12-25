"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DayView } from "@/server/slots";

type State = { status: "loading" | "error"; days: null } | { status: "ready"; days: DayView[] };

export function useSlots(mode: "home" | "lab" | null) {
  const [state, setState] = useState<State>({ status: "loading", days: null });
  const latest = useRef(0);
  const load = useCallback(async () => {
    if (!mode) return;
    const n = ++latest.current;
    setState({ status: "loading", days: null });
    try {
      const r = await fetch(`/api/slots?mode=${mode}`, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
      if (!r.ok) throw new Error();
      const { days } = (await r.json()) as { days: DayView[] };
      if (n === latest.current) setState({ status: "ready", days });
    } catch {
      if (n === latest.current) setState({ status: "error", days: null });
    }
  }, [mode]);
  useEffect(() => { void load(); }, [load]);
  return { ...state, reload: load };
}
