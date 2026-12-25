"use client";
import { Link2, MessageCircle, Phone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "cn";
import { Button, buttonVariants } from "../ui/button";
import { FieldError } from "../ui/field";
import { inputClass } from "../ui/input";
import { send } from "./api";

/** The patient's private status page, to send again if they lost it. */
export function CopyStatusLink({ path }: { path: string }) {
  return <Button variant="outline" size="sm" onClick={async () => { try { await navigator.clipboard.writeText(window.location.origin + path); toast("Patient's status link copied"); } catch { toast("Your browser did not allow copying. Try again."); } }}><Link2 aria-hidden />Copy status link</Button>;
}

export function NoteForm({ path, note }: { path: string; note: string }) {
  const [value, setValue] = useState(note);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form className="flex flex-col items-start gap-2" onSubmit={async (e) => {
      e.preventDefault();
      if (busy) return;
      setBusy(true);
      setError(null);
      const r = await send(path, { action: "note", note: value });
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

/** Demo records use made-up numbers that start with 60000000, so those are never dialled. */
export function PatientContact({ mobile, text }: { mobile: string; text: string }) {
  const cls = buttonVariants({ variant: "outline", size: "sm" });
  if (mobile.startsWith("60000000")) {
    const say = () => toast("This is a made-up demo number. It works for bookings you make with a real number.");
    return <div className="flex flex-wrap gap-2"><button type="button" className={cls} onClick={say}><Phone aria-hidden />Call patient</button><button type="button" className={cls} onClick={say}><MessageCircle aria-hidden />WhatsApp patient</button></div>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      <a className={cls} href={`tel:+91${mobile}`}><Phone aria-hidden />Call patient</a>
      <a className={cls} target="_blank" rel="noreferrer" href={`https://wa.me/91${mobile}?text=${encodeURIComponent(text)}`}><MessageCircle aria-hidden />WhatsApp patient</a>
    </div>
  );
}
