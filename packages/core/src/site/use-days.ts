"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type State<D> = { status: "loading" | "error"; days: null } | { status: "ready"; days: D[] };

/** Loads free times from a web address. null waits until the patient has chosen enough. */
export function useDays<D>(url: string | null) {
  const [state, setState] = useState<State<D>>({ status: "loading", days: null });
  const latest = useRef(0);
  const load = useCallback(async () => {
    if (!url) return;
    const n = ++latest.current;
    setState({ status: "loading", days: null });
    try {
      const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
      if (!r.ok) throw new Error();
      const { days } = (await r.json()) as { days: D[] };
      if (n === latest.current) setState({ status: "ready", days });
    } catch {
      if (n === latest.current) setState({ status: "error", days: null });
    }
  }, [url]);
  useEffect(() => { void load(); }, [load]);
  return { ...state, reload: load };
}
