"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DayView } from "@/server/slots";
import { formatDay, formatRange, indiaTime } from "@990labs/core/lib/time";
import { Button } from "@990labs/core/ui/button";
import { inputClass } from "@990labs/core/ui/input";
import { send } from "@990labs/core/admin/api";

/** Free times for the next 7 days, in one plain list. `fresh` changes to load the times again. */
export function TimeChoice({ id, mode, value, onChange, invalid, describedBy, fresh = 0 }: { id: string; mode: "home" | "lab"; value: string; onChange: (slotId: string) => void; invalid?: boolean; describedBy?: string; fresh?: number }) {
  const [days, setDays] = useState<DayView[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const call = useRef(0);
  const load = useCallback(async () => {
    const n = ++call.current;
    setDays(null);
    setProblem(null);
    const r = await send<{ days: DayView[] }>("/api/admin/slots", { mode });
    if (n !== call.current) return;
    if (r.ok) setDays(r.data.days); else setProblem(r.message);
  }, [mode]);
  useEffect(() => { void load(); }, [load, fresh]);
  if (problem) return <p role="alert" className="flex flex-wrap items-center gap-3">{problem}<Button type="button" size="sm" variant="outline" onClick={load}>Load times again</Button></p>;
  return (
    <select id={id} value={value} disabled={!days} aria-invalid={invalid} aria-describedby={describedBy} onChange={(e) => onChange(e.target.value)} className={inputClass}>
      <option value="">{days ? "Choose a time" : "Loading times"}</option>
      {days?.map((d) => { const open = d.slots.filter((s) => s.state === "open"); return open.length > 0 && <optgroup key={d.day} label={formatDay(indiaTime(d.day, "12:00"))}>{open.map((s) => <option key={s.id} value={s.id}>{formatDay(s.start)}, {formatRange(s.start, s.end)}</option>)}</optgroup>; })}
    </select>
  );
}
