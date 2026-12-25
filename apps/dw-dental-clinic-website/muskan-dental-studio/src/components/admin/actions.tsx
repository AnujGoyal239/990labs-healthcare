"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { send } from "@990labs/core/admin/api";
import { Button } from "@990labs/core/ui/button";
import { Field, describe } from "@990labs/core/ui/field";
import { inputClass } from "@990labs/core/ui/input";
import { useSite } from "@/components/site/provider";
import type { Status } from "@/db/schema";
import { statusLabel } from "@/lib/status";
import { TimeSelect } from "./time-select";

function useChange(id: string, status: Status) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const change = async (to: Status, name?: string) => {
    if (busy) return;
    setBusy(true);
    const r = await send(`/api/admin/bookings/${id}`, { action: "status", from: status, to });
    toast(r.ok ? `${name ? `${name}: ` : ""}${statusLabel[to]}` : r.message);
    setBusy(false);
    router.refresh();
  };
  return { busy, change };
}

/** `started` is true once the appointment time has come. Only then can staff say whether the patient came. */
export function StatusActions({ id, status, started }: { id: string; status: Status; started: boolean }) {
  const { busy, change } = useChange(id, status);
  const [asking, setAsking] = useState(false);
  if (status !== "requested" && status !== "confirmed") return null;
  if (asking)
    return <div className="flex flex-wrap items-center gap-2"><p role="status" className="w-full font-bold">Cancel this appointment? Its time becomes free, and this cannot be undone.</p><Button aria-disabled={busy} onClick={() => change("cancelled")}>Yes, cancel appointment</Button><Button variant="outline" onClick={() => setAsking(false)}>Keep appointment</Button></div>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === "requested" && <Button aria-disabled={busy} onClick={() => change("confirmed")}>Confirm appointment</Button>}
      {status === "confirmed" && started && <><Button aria-disabled={busy} onClick={() => change("completed")}>Mark visit completed</Button><Button variant="outline" aria-disabled={busy} onClick={() => change("no_show")}>Mark no-show</Button></>}
      <Button variant="outline" onClick={() => setAsking(true)}>Cancel appointment</Button>
      {status === "confirmed" && !started && <p className="w-full text-base text-muted-foreground">You can mark it completed or no-show once the appointment starts.</p>}
    </div>
  );
}

/** One tap to the next step, for lists. */
export function QuickStep({ id, status, name, started }: { id: string; status: Status; name: string; started: boolean }) {
  const { busy, change } = useChange(id, status);
  const to = status === "requested" ? "confirmed" : status === "confirmed" && started ? "completed" : null;
  if (!to) return null;
  return <Button size="sm" variant={to === "confirmed" ? "default" : "outline"} aria-disabled={busy} onClick={() => change(to, name)}>{to === "confirmed" ? "Confirm" : "Mark completed"}<span className="sr-only"> for {name}</span></Button>;
}

export function MoveForm({ id, treatment, dentist }: { id: string; treatment: string; dentist: string }) {
  const site = useSite();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [who, setWho] = useState(dentist);
  const [to, setTo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState(0);
  if (!open) return <Button variant="link" className="self-start" onClick={() => setOpen(true)}>Change time or dentist</Button>;
  return (
    <form className="flex flex-col gap-3 rounded-lg bg-tint p-4" onSubmit={async (e) => {
      e.preventDefault();
      if (busy) return;
      if (!to) return setError("Choose a new time");
      setBusy(true);
      const r = await send(`/api/admin/bookings/${id}`, { action: "move", dentist: who, start: to });
      setBusy(false);
      if (r.ok) { toast("Appointment moved. Tell the patient."); return router.refresh(); }
      setError(r.message); setTo(""); setFresh((n) => n + 1);
    }}>
      <Field id="move-dentist" label="Dentist"><select id="move-dentist" className={inputClass} value={who} onChange={(e) => { setWho(e.target.value); setTo(""); }}>{site.dentists.filter((d) => d.treats.includes(treatment as never)).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
      <Field id="move" label="New time" error={error ?? undefined}><TimeSelect id="move" treatment={treatment} dentist={who} moving={id} value={to} fresh={fresh} invalid={!!error} describedBy={describe("move", false, !!error)} onChange={(v) => { setTo(v); setError(null); }} /></Field>
      <div className="flex flex-wrap gap-2"><Button type="submit" size="sm" aria-disabled={busy}>Save new time</Button><Button type="button" size="sm" variant="outline" onClick={() => setOpen(false)}>Keep old time</Button></div>
    </form>
  );
}
