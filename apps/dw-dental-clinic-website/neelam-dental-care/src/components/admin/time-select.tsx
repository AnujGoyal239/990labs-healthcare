"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { send } from "@990labs/core/admin/api";
import { formatDay, formatTime, indiaTime } from "@990labs/core/lib/time";
import { Button } from "@990labs/core/ui/button";
import { inputClass } from "@990labs/core/ui/input";
import type { DayView } from "@/server/availability";

/** Free times in one plain list. `fresh` changes to load them again. `moving` is an appointment whose own time counts as free. */
export function TimeSelect({ id, treatment, dentist, moving, value, onChange, invalid, describedBy, fresh = 0 }: { id: string; treatment: string; dentist: string; moving?: string; value: string; onChange: (start: string) => void; invalid?: boolean; describedBy?: string; fresh?: number }) {
  const [days, setDays] = useState<DayView[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const call = useRef(0);
  const load = useCallback(async () => {
    if (!treatment) return;
    const n = ++call.current;
    setDays(null);
    setProblem(null);
    const r = await send<{ days: DayView[] }>("/api/admin/times", { treatment, dentist, moving });
    if (n !== call.current) return;
    if (r.ok) setDays(r.data.days); else setProblem(r.message);
  }, [treatment, dentist, moving]);
  useEffect(() => { void load(); }, [load, fresh]);
  if (problem) return <p role="alert" className="flex flex-wrap items-center gap-3">{problem}<Button type="button" size="sm" variant="outline" onClick={load}>Load times again</Button></p>;
  return (
    <select id={id} value={value} disabled={!days} aria-invalid={invalid} aria-describedby={describedBy} onChange={(e) => onChange(e.target.value)} className={inputClass}>
      <option value="">{!treatment ? "Choose a reason first" : days ? "Choose a time" : "Loading times"}</option>
      {days?.map((d) => d.times.length > 0 && <optgroup key={d.day} label={formatDay(indiaTime(d.day, "12:00"))}>{d.times.map((t) => <option key={t.start} value={t.start}>{formatDay(t.start)}, {formatTime(t.start)}</option>)}</optgroup>)}
    </select>
  );
}
