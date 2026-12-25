"use client";
import { Link2, MessageCircle, Phone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import type { Status } from "@/db/schema";
import { canChange, nextStep, statusLabel } from "@/lib/status";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldError, describe } from "@/components/ui/field";
import { inputClass } from "@/components/ui/input";
import { useSite } from "@/components/site/provider";
import { cn } from "@/lib/utils";
import { send } from "./api";
import { TimeChoice } from "./time-choice";

export function StatusActions({ id, status }: { id: string; status: Status }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const next = nextStep[status];
  const change = async (to: Status) => {
    if (busy) return;
    setBusy(true);
    const r = await send(`/api/admin/bookings/${id}`, { action: "status", from: status, to });
    toast(r.ok ? `Status changed to ${statusLabel[to]}` : r.message);
    setBusy(false);
    setAsking(false);
    router.refresh();
  };
  if (!next) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {asking ? (
        <><p role="status" className="w-full font-bold">Cancel this booking? This cannot be undone.</p>
          <Button aria-disabled={busy} onClick={() => change("cancelled")}>Yes, cancel booking</Button>
          <Button variant="outline" onClick={() => setAsking(false)}>Keep booking</Button></>
      ) : (
        <><Button aria-disabled={busy} onClick={() => change(next.to)}>{next.label}</Button>
          {canChange(status, "cancelled") && <Button variant="outline" onClick={() => setAsking(true)}>Cancel booking</Button>}</>
      )}
    </div>
  );
}

/** One tap to the next step, for lists. */
export function NextStatus({ id, status, name }: { id: string; status: Status; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const next = nextStep[status];
  if (!next) return null;
  return (
    <Button size="sm" variant={status === "new" ? "default" : "outline"} aria-disabled={busy} onClick={async () => {
      if (busy) return;
      setBusy(true);
      const r = await send(`/api/admin/bookings/${id}`, { action: "status", from: status, to: next.to });
      toast(r.ok ? `${name}: ${statusLabel[next.to].toLowerCase()}` : r.message);
      setBusy(false);
      router.refresh();
    }}>{next.short}<span className="sr-only"> for {name}</span></Button>
  );
}

export function MoveTime({ id, mode }: { id: string; mode: "home" | "lab" }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState(0);
  if (!open) return <Button variant="link" className="self-start" onClick={() => setOpen(true)}>Change the time</Button>;
  return (
    <form className="flex flex-col gap-3 rounded-lg bg-tint p-4" onSubmit={async (e) => {
      e.preventDefault();
      if (busy) return;
      if (!to) return setError("Choose a new time");
      setBusy(true);
      const r = await send(`/api/admin/bookings/${id}`, { action: "move", slotId: to });
      setBusy(false);
      if (r.ok) { toast("Time changed. Tell the patient."); return router.refresh(); }
      setError(r.message); setTo(""); setFresh((n) => n + 1);
    }}>
      <Field id="move" label="New time" error={error ?? undefined}><TimeChoice id="move" mode={mode} value={to} fresh={fresh} invalid={!!error} describedBy={describe("move", false, !!error)} onChange={(v) => { setTo(v); setError(null); }} /></Field>
      <div className="flex flex-wrap gap-2"><Button type="submit" size="sm" aria-disabled={busy}>Save new time</Button><Button type="button" size="sm" variant="outline" onClick={() => setOpen(false)}>Keep old time</Button></div>
    </form>
  );
}

/** The patient's private status page, to send again if they lost it. */
export function CopyLink({ path }: { path: string }) {
  return <Button variant="outline" size="sm" onClick={async () => { try { await navigator.clipboard.writeText(window.location.origin + path); toast("Patient's status link copied"); } catch { toast("Your browser did not allow copying. Try again."); } }}><Link2 aria-hidden />Copy status link</Button>;
}

export function NoteForm({ id, note }: { id: string; note: string }) {
  const [value, setValue] = useState(note);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form className="flex flex-col items-start gap-2" onSubmit={async (e) => {
      e.preventDefault();
      if (busy) return;
      setBusy(true);
      setError(null);
      const r = await send(`/api/admin/bookings/${id}`, { action: "note", note: value });
      if (r.ok) toast("Note saved"); else setError(r.message);
      setBusy(false);
    }}>
      <label htmlFor="note" className="text-xl font-bold">Internal note</label>
      <p id="note-hint" className="text-base text-muted-foreground">Only staff can see this.</p>
      <textarea id="note" rows={4} maxLength={1000} aria-describedby="note-hint" value={value} onChange={(e) => setValue(e.target.value)} className={cn(inputClass, "py-3")} />
      {error && <FieldError id="note-error">{error}</FieldError>}
      <Button type="submit" variant="outline" size="sm" aria-disabled={busy}>Save note</Button>
    </form>
  );
}

/** Demo bookings use made-up numbers that start with 60000000, so those are never dialled. */
export function PatientContact({ mobile, publicId }: { mobile: string; publicId: string }) {
  const site = useSite();
  const cls = buttonVariants({ variant: "outline", size: "sm" });
  if (mobile.startsWith("60000000")) {
    const say = () => toast("This is a made-up demo number. It works for bookings you make with a real number.");
    return <div className="flex flex-wrap gap-2"><button type="button" className={cls} onClick={say}><Phone aria-hidden />Call patient</button><button type="button" className={cls} onClick={say}><MessageCircle aria-hidden />WhatsApp patient</button></div>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      <a className={cls} href={`tel:+91${mobile}`}><Phone aria-hidden />Call patient</a>
      <a className={cls} target="_blank" rel="noreferrer" href={`https://wa.me/91${mobile}?text=${encodeURIComponent(`Hello from ${site.name}. This is about your booking ${publicId}.`)}`}><MessageCircle aria-hidden />WhatsApp patient</a>
    </div>
  );
}
