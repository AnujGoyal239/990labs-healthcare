"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { send } from "./api";

/** A filtered list that checks for new records every 15 seconds. `waiting` counts the ones staff have not handled. */
export function useList<L, F extends object>({ path, first, start, waiting, noun }: { path: string; first: L; start: F; waiting: (list: L) => number; noun: string }) {
  const [list, setList] = useState(first);
  const [filter, setFilter] = useState(start);
  const [problem, setProblem] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const call = useRef(0);
  const count = useRef(waiting);
  const fresh = useRef(waiting(first));

  const load = useCallback(async (f: F) => {
    const n = ++call.current;
    const r = await send<L>(path, f);
    if (n !== call.current) return; // A newer request already answered.
    setLoading(false);
    if (!r.ok) return setProblem(r.message);
    setProblem(null);
    setList(r.data);
    const more = count.current(r.data) - fresh.current;
    fresh.current = count.current(r.data);
    if (more > 0) toast(more === 1 ? `1 new ${noun}` : `${more} new ${noun}s`);
  }, [path, noun]);

  // Typing waits a moment.
  useEffect(() => {
    const soon = setTimeout(() => void load(filter), 250);
    const back = () => { if (!document.hidden) void load(filter); };
    const timer = setInterval(back, 15_000);
    document.addEventListener("visibilitychange", back);
    return () => { clearTimeout(soon); clearInterval(timer); document.removeEventListener("visibilitychange", back); };
  }, [filter, load]);

  const set = (p: Partial<F>) => { setLoading(true); setFilter((f) => ({ ...f, ...p })); };
  return { list, filter, set, problem, loading, retry: () => load(filter) };
}
