"use client";
import { Printer } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@990labs/core/ui/button";
import { inputClass } from "@990labs/core/ui/input";
import { send } from "@990labs/core/admin/api";

export const PrintButton = () => <Button variant="outline" size="sm" className="print:hidden" onClick={() => window.print()}><Printer aria-hidden />Print this day</Button>;

export function DayPicker({ day }: { day: string }) {
  const router = useRouter();
  return <label className="ml-auto flex items-center gap-2 max-sm:ml-0"><span className="text-base font-bold whitespace-nowrap">Go to</span><input type="date" defaultValue={day} onChange={(e) => { if (/^20\d\d-/.test(e.target.value)) router.push(`/admin/schedule?day=${e.target.value}`); }} className={`${inputClass} min-h-11 text-base`} /></label>;
}

export function CloseTime({ day, id, closed, time }: { day: string; id: string; closed: boolean; time: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button variant="link" size="sm" className="text-base" aria-disabled={busy} onClick={async () => {
      if (busy) return;
      setBusy(true);
      const r = await send("/api/admin/schedule", { day, id, closed: !closed });
      toast(r.ok ? (closed ? "Time opened for bookings" : "Time closed to new bookings") : r.message);
      setBusy(false);
      router.refresh();
    }}>{closed ? "Open time" : "Close time"}<span className="sr-only"> for {time}</span></Button>
  );
}
