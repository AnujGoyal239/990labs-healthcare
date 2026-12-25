"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { toast } from "sonner";
import { bookingSchema, type CartItem } from "@/lib/booking-schema";
import { addItem, sameItem, searchTests, summarise } from "@/lib/cart";
import { rupees } from "@990labs/core/lib/money";
import { useSite } from "@/components/site/provider";
import { Button } from "@990labs/core/ui/button";
import { Checkbox } from "@990labs/core/ui/checkbox";
import { Field, FieldError, describe } from "@990labs/core/ui/field";
import { Input, inputClass } from "@990labs/core/ui/input";
import { cn } from "cn";
import { send } from "@990labs/core/admin/api";
import { Panel } from "@990labs/core/admin/parts";
import { TimeChoice } from "./time-choice";

interface Values { key: string; mode: "home" | "lab"; items: CartItem[]; slotId: string; name: string; age: string; mobile: string; consent: boolean; pin: string; address: string }
export type KnownPatient = Pick<Values, "name" | "age" | "mobile" | "address" | "pin">;

export function NewBooking({ patient }: { patient?: KnownPatient }) {
  const site = useSite();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [failed, setFailed] = useState<string | null>(null);
  const [fresh, setFresh] = useState(0);
  const [saved, setSaved] = useState(false);
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<Values>({
    // The website's own rules, so staff and patients can never save different things.
    resolver: zodResolver(bookingSchema) as unknown as Resolver<Values>,
    defaultValues: { key: "", mode: "lab", items: [], slotId: "", name: "", age: "", mobile: "", consent: false, pin: "", address: "", ...patient },
  });
  // One key for each form, so a double click or a retry saves one booking.
  useEffect(() => setValue("key", crypto.randomUUID()), [setValue]);
  const [mode, items, slotId, consent] = [watch("mode"), watch("items"), watch("slotId"), watch("consent")];
  const sum = summarise(site, items, mode);
  const put = (next: CartItem[]) => setValue("items", next, { shouldValidate: !!errors.items });
  const add = (item: CartItem) => {
    const r = addItem(site, items, item);
    put(r.items);
    if (r.covered) toast(`Already in the ${r.covered} package`);
  };
  const found = q.trim() ? searchTests(site, q).slice(0, 6) : site.tests.filter((t) => site.popular.includes(t.id));
  const packs = site.packages.filter((p) => !q.trim() || p.name.toLowerCase().includes(q.trim().toLowerCase()));
  const text = (id: "name" | "age" | "mobile" | "address", label: string, props: React.ComponentProps<"input"> = {}) => (
    <Field id={id} label={label} error={errors[id]?.message}><Input id={id} autoComplete="off" aria-invalid={!!errors[id]} aria-describedby={describe(id, false, !!errors[id])} {...props} {...register(id)} /></Field>
  );

  return (
    <form method="post" noValidate className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]" onSubmit={handleSubmit(async (v) => {
      if (saved) return;
      setFailed(null);
      const r = await send<{ id: string }>("/api/admin/new", v);
      if (r.ok) { setSaved(true); toast("Booking saved"); router.push(`/admin/bookings/${r.data.id}`); return; }
      setFailed(r.message);
      setFresh((n) => n + 1);
    }, () => setFailed(null))}>
      <div className="flex min-w-0 flex-col gap-6">
        <Panel title="1. Tests">
          <Field id="find" label="Find a test or package" error={errors.items?.message}><Input id="find" inputMode="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} aria-invalid={!!errors.items} aria-describedby={describe("find", false, !!errors.items)} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} /></Field>
          <ul aria-label="Tests and packages to add" className="mt-3 flex flex-wrap gap-2">
            {[...found.map((t) => ({ type: "test" as const, id: t.id, name: t.short, price: t.price })), ...packs.map((p) => ({ type: "package" as const, id: p.id, name: p.name, price: p.price }))].filter((i) => !items.some((x) => sameItem(x, i))).map((i) => (
              <li key={i.type + i.id}><button type="button" onClick={() => add({ type: i.type, id: i.id })} className="flex min-h-11 items-center gap-1.5 rounded-md bg-tint-strong px-3 text-base font-medium hover:bg-[color-mix(in_oklch,var(--tint-strong),var(--text)_10%)]"><Plus aria-hidden className="size-4" /><span className="sr-only">Add </span>{i.name}<span className="num text-muted-foreground">{rupees(i.price)}</span></button></li>
            ))}
          </ul>
          {!found.length && !packs.length && <p className="text-base">No test matches. Try another name.</p>}
        </Panel>
        <Panel title="2. Place and time">
          <fieldset><legend className="mb-1.5 font-bold">Where</legend>
            <div className="grid grid-cols-2 gap-2">{(["lab", "home"] as const).map((m) => (
              <label key={m} className={cn("flex min-h-12 cursor-pointer items-center gap-2.5 rounded-md border-2 px-3 font-medium", mode === m ? "border-primary bg-tint-strong" : "border-input")}><input type="radio" value={m} className="size-5 accent-[var(--brand-text)]" {...register("mode", { onChange: () => setValue("slotId", "") })} />{m === "lab" ? "At the lab" : "At home"}</label>
            ))}</div></fieldset>
          {mode === "home" && sum.labOnly.length > 0 && <p role="alert" className="mt-3 font-medium text-destructive">{sum.labOnly.map((t) => t.short).join(", ")} can only be done at the lab.</p>}
          <div className="mt-4 grid gap-4">
            {mode === "home" && <>
              <Field id="pin" label="Area" error={errors.pin && "Choose an area"}><select id="pin" className={inputClass} aria-invalid={!!errors.pin} aria-describedby={describe("pin", false, !!errors.pin)} {...register("pin")}><option value="">Choose an area</option>{site.areas.map((a) => <option key={a.pin} value={a.pin}>{a.name}, {a.pin}</option>)}</select></Field>
              {text("address", "Address for collection")}
            </>}
            <Field id="time" label="Time" error={errors.slotId && "Choose a time"}><TimeChoice id="time" mode={mode} value={slotId} fresh={fresh} invalid={!!errors.slotId} describedBy={describe("time", false, !!errors.slotId)} onChange={(v) => setValue("slotId", v, { shouldValidate: true })} /></Field>
          </div>
        </Panel>
        <Panel title="3. Patient"><div className="grid gap-4 sm:grid-cols-2"><div className="sm:col-span-2">{text("name", "Patient's full name")}</div>{text("age", "Age in years", { inputMode: "numeric" })}{text("mobile", "Mobile number", { type: "tel", inputMode: "tel" })}</div></Panel>
      </div>
      <div className="lg:sticky lg:top-4"><Panel title="Check and save">
        {sum.lines.length ? <ul>{sum.lines.map((l) => <li key={l.type + l.id} className="flex items-center gap-2 border-b"><span className="min-w-0 flex-1 py-2 leading-snug">{l.name}</span><span className="num">{rupees(l.price)}</span><button type="button" aria-label={`Remove ${l.name}`} onClick={() => put(items.filter((i) => !sameItem(i, l)))} className="flex size-11 items-center justify-center rounded-md hover:bg-tint"><X aria-hidden className="size-5" /></button></li>)}
          {sum.fee > 0 && <li className="flex justify-between gap-3 border-b py-2.5 pr-13"><span>Home collection</span><span className="num">{rupees(sum.fee)}</span></li>}</ul> : <p className="text-muted-foreground">Tests you add appear here.</p>}
        <p className="flex justify-between py-3 text-xl font-bold"><span>Total</span><span className="num" aria-live="polite">{rupees(sum.total)}</span></p>
        <label className="flex cursor-pointer items-start gap-3"><Checkbox checked={consent} onCheckedChange={(v) => setValue("consent", v === true, { shouldValidate: true })} aria-invalid={!!errors.consent} aria-describedby={describe("consent", false, !!errors.consent)} /><span className="leading-snug">The patient agrees that the lab can use these details for this booking.</span></label>
        <div className="mt-2"><FieldError id="consent-error">{errors.consent && "Ask the patient, then tick the box"}</FieldError></div>
        {failed && <div className="mt-2"><FieldError id="new-failed">{failed}</FieldError></div>}
        <Button type="submit" className="mt-4 w-full" aria-disabled={isSubmitting || saved}>{isSubmitting ? "Saving booking" : "Save booking"}</Button>
      </Panel></div>
    </form>
  );
}
