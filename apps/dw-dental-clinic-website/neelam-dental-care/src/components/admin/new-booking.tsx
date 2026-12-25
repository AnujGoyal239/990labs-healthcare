"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { toast } from "sonner";
import { send } from "@990labs/core/admin/api";
import { Panel } from "@990labs/core/admin/parts";
import { formatLongDay, formatTime } from "@990labs/core/lib/time";
import { uuid } from "@990labs/core/lib/uuid";
import { TextInput } from "@990labs/core/site/steps";
import { Button } from "@990labs/core/ui/button";
import { Checkbox } from "@990labs/core/ui/checkbox";
import { Field, FieldError, describe } from "@990labs/core/ui/field";
import { inputClass } from "@990labs/core/ui/input";
import { useSite } from "@/components/site/provider";
import { ANY, requestSchema } from "@/lib/request-schema";
import { TimeSelect } from "./time-select";

interface Values { key: string; treatment: string; urgent: boolean; dentist: string; start: string; name: string; mobile: string; visit: string; age: string; guardian: string; note: string; consent: boolean }
export type Known = Pick<Values, "name" | "mobile" | "age" | "guardian">;

export function NewBooking({ patient }: { patient?: Known }) {
  const site = useSite();
  const router = useRouter();
  const [failed, setFailed] = useState<string | null>(null);
  const [fresh, setFresh] = useState(0);
  const [saved, setSaved] = useState(false);
  const form = useForm<Values>({
    // The website's own rules, so staff and patients can never save different things.
    resolver: zodResolver(requestSchema) as unknown as Resolver<Values>,
    defaultValues: { key: "", treatment: "", urgent: false, dentist: ANY, start: "", name: "", mobile: "", visit: patient ? "returning" : "new", age: "adult", guardian: "", note: "", consent: false, ...patient },
  });
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = form;
  // One key for each form, so a double click or a retry saves one appointment.
  useEffect(() => setValue("key", uuid()), [setValue]);
  const [treatment, dentist, start, age, consent, urgent] = [watch("treatment"), watch("dentist"), watch("start"), watch("age"), watch("consent"), watch("urgent")];
  const chosen = site.treatments.find((t) => t.id === treatment);
  const able = site.dentists.filter((d) => !chosen || d.treats.includes(chosen.id));
  const pick = (k: "visit" | "age", legend: string, options: [string, string][]) => (
    <fieldset><legend className="mb-1.5 font-bold">{legend}</legend><div className="grid grid-cols-2 gap-2">{options.map(([v, l]) => <label key={v} className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-md border-2 border-input px-3 font-medium has-checked:border-primary has-checked:bg-tint-strong"><input type="radio" value={v} className="size-5 accent-[var(--brand-text)]" {...register(k)} />{l}</label>)}</div></fieldset>
  );
  return (
    <form method="post" noValidate className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]" onSubmit={handleSubmit(async (v) => {
      if (saved) return;
      setFailed(null);
      const r = await send<{ id: string }>("/api/admin/new", v);
      if (r.ok) { setSaved(true); toast("Booking saved"); router.push(`/admin/bookings/${r.data.id}`); return; }
      setFailed(r.message); setValue("start", ""); setFresh((n) => n + 1);
    }, () => setFailed(null))}>
      <div className="flex min-w-0 flex-col gap-6">
        <Panel title="1. Visit"><div className="grid gap-4">
          <Field id="treatment" label="Reason" error={errors.treatment && "Choose a reason"}><select id="treatment" className={inputClass} aria-invalid={!!errors.treatment} aria-describedby={describe("treatment", false, !!errors.treatment)} {...register("treatment", { onChange: () => { setValue("dentist", ANY); setValue("start", ""); } })}><option value="">Choose a reason</option>{site.groups.map((g) => <optgroup key={g.id} label={g.name}>{site.treatments.filter((t) => t.group === g.id).map((t) => <option key={t.id} value={t.id}>{t.name} ({t.minutes} min)</option>)}</optgroup>)}</select></Field>
          <Field id="dentist" label="Dentist"><select id="dentist" className={inputClass} {...register("dentist", { onChange: () => setValue("start", "") })}><option value={ANY}>Any available dentist</option>{able.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
          <Field id="start" label="Time" error={errors.start && "Choose a time"}><TimeSelect id="start" treatment={treatment} dentist={dentist} value={start} fresh={fresh} invalid={!!errors.start} describedBy={describe("start", false, !!errors.start)} onChange={(v) => setValue("start", v, { shouldValidate: true })} /></Field>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium"><Checkbox checked={urgent} onCheckedChange={(v) => setValue("urgent", v === true)} />This is urgent</label>
        </div></Panel>
        <Panel title="2. Patient"><div className="grid gap-4">
          <TextInput form={form} name="name" label="Patient's full name" autoComplete="off" />
          <TextInput form={form} name="mobile" label="Mobile number" type="tel" inputMode="tel" autoComplete="off" />
          {pick("visit", "First visit?", [["new", "New patient"], ["returning", "Been here before"]])}
          {pick("age", "Age", [["adult", "18 or over"], ["under18", "Under 18"]])}
          {age === "under18" && <TextInput form={form} name="guardian" label="Parent or guardian's full name" autoComplete="off" />}
        </div></Panel>
      </div>
      <div className="lg:sticky lg:top-4"><Panel title="Check and save">
        <p className="font-bold">{chosen?.name ?? "No reason chosen"}</p><p className="num">{start ? `${formatLongDay(start)}, ${formatTime(start)}` : "No time chosen"}</p><p className="mb-4">{dentist === ANY ? "Any available dentist" : site.dentists.find((d) => d.id === dentist)?.name}</p>
        <label className="flex cursor-pointer items-start gap-3"><Checkbox checked={consent} onCheckedChange={(v) => setValue("consent", v === true, { shouldValidate: true })} aria-invalid={!!errors.consent} aria-describedby={describe("consent", false, !!errors.consent)} /><span className="leading-snug">{age === "under18" ? "The parent or guardian agrees" : "The patient agrees"} that the clinic can use these details for this appointment.</span></label>
        <div className="mt-2"><FieldError id="consent-error">{errors.consent && "Ask first, then tick the box"}</FieldError></div>
        {failed && <div className="mt-2"><FieldError id="new-failed">{failed}</FieldError></div>}
        <Button type="submit" className="mt-4 w-full" aria-disabled={isSubmitting || saved}>{isSubmitting ? "Saving booking" : "Save as confirmed"}</Button>
      </Panel></div>
    </form>
  );
}
