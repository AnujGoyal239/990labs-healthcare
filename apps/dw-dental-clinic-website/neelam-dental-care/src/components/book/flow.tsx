"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronUp } from "lucide-react";
import * as m from "motion/react-m";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { cn } from "cn";
import { formatLongDay, formatTime, indiaDay } from "@990labs/core/lib/time";
import { uuid } from "@990labs/core/lib/uuid";
import { DayPicker, NextButton, ReviewRow, StepBar, TextInput, TimesLoading, focusError } from "@990labs/core/site/steps";
import { useDays } from "@990labs/core/site/use-days";
import { Button, buttonVariants } from "@990labs/core/ui/button";
import { Checkbox } from "@990labs/core/ui/checkbox";
import { Drawer, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger } from "@990labs/core/ui/drawer";
import { Field, FieldError, describe } from "@990labs/core/ui/field";
import { inputClass } from "@990labs/core/ui/input";
import { RadioGroup, RadioGroupItem } from "@990labs/core/ui/radio-group";
import type { TreatmentId } from "../../../sites/treatments";
import { ContactLink } from "@/components/site/contact";
import { useSite } from "@/components/site/provider";
import { DentistArt } from "@/components/site/scenes";
import { ToothArt } from "@/components/site/tooth-art";
import { UrgentHelp } from "@/components/site/urgent";
import { ANY, detailsSchema } from "@/lib/request-schema";
import { PRICE_NOTE, priceText } from "@/lib/site-view";

const steps = ["reason", "dentist", "time", "details", "review"] as const;
type Step = (typeof steps)[number];
const titles: Record<Step, string> = { reason: "What is the visit for?", dentist: "Who would you like to see?", time: "When suits you?", details: "Who is the patient?", review: "Check and send" };
const nextLabel: Record<Step, string> = { reason: "Choose dentist", dentist: "Choose time", time: "Enter details", details: "Check request", review: "Send request" };

type Reason = TreatmentId | "urgent";
export interface Details { name: string; mobile: string; visit: "new" | "returning" | ""; age: "adult" | "under18" | ""; guardian: string; note: string }
interface Times { day: string; work: boolean; times: { start: string; end: string }[] }
type Problem = { text: string; token?: string; retry?: boolean } | null;

const option = "flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-transparent bg-surface p-3 shadow-[0_2px_0_var(--border)] transition-colors duration-150 hover:border-foreground has-data-checked:border-primary has-data-checked:bg-tint";

export function BookingFlow({ start }: { start: { reason: Reason | null; dentist: string | null } }) {
  const site = useSite();
  const router = useRouter();
  const [reason, setReason] = useState<Reason | null>(start.reason);
  const [wanted, setWanted] = useState<string | null>(start.dentist);
  const [time, setTime] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("reason");
  const [forward, setForward] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [problem, setProblem] = useState<Problem>(null);
  const [consent, setConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const key = useRef<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const urgent = reason === "urgent";
  const treatment = site.treatments.find((t) => t.id === (urgent ? "consultation" : reason));
  const able = site.dentists.filter((d) => treatment && d.treats.includes(treatment.id));
  // A dentist chosen earlier is dropped when they do not do the new treatment.
  const dentist = wanted === ANY || able.some((d) => d.id === wanted) ? wanted : null;
  const lost = wanted && !dentist && treatment ? site.dentists.find((d) => d.id === wanted) : undefined;
  const slots = useDays<Times>(treatment && dentist && steps.indexOf(step) >= 2 ? `/api/times?${new URLSearchParams({ treatment: treatment.id, dentist })}` : null);
  const chosen = slots.days?.flatMap((d) => d.times).find((t) => t.start === time);
  const form = useForm<Details>({ resolver: zodResolver(detailsSchema) as unknown as Resolver<Details>, defaultValues: { name: "", mobile: "", visit: "", age: "", guardian: "", note: "" }, mode: "onTouched" });
  const child = form.watch("age") === "under18";
  const dentistName = dentist === ANY ? "Any available dentist" : able.find((d) => d.id === dentist)?.name;

  const go = useCallback((to: Step, push = true) => {
    setStep((from) => { setForward(steps.indexOf(to) > steps.indexOf(from)); return to; });
    setError(null);
    moved.current = true;
    if (push) window.history.pushState({ ...window.history.state, dwStep: to }, "");
  }, []);

  // The phone's back button goes to the previous step instead of leaving the page.
  useEffect(() => {
    const back = (e: PopStateEvent) => { if (window.location.pathname === "/book") { setProblem(null); go((e.state?.dwStep ?? "reason") as Step, false); } };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [go]);

  // Move focus to the new step, so keyboard and screen reader users start in the right place.
  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  /** Says what is missing in a step, or null when it is complete. */
  const missing = (s: Step): string | null => {
    if (s === "reason") return reason ? null : "Choose a reason for the visit.";
    if (s === "dentist") return dentist ? null : "Choose a dentist, or any available dentist.";
    if (s === "time") return chosen ? null : slots.status === "ready" ? "Choose a free time to continue." : "Wait for the times to load, then choose one.";
    return null;
  };
  const showError = (text: string) => { setError(text); focusError(); };

  async function next() {
    setProblem(null);
    for (const s of steps.slice(0, steps.indexOf(step) + 1)) {
      const gap = missing(s);
      if (gap) { if (s !== step) go(s); showError(gap); return; }
      if (s === "details" && !(await form.trigger(undefined, { shouldFocus: true }))) { if (step !== s) go(s); focusError(); return; }
    }
    if (step === "review") return submit();
    go(steps[steps.indexOf(step) + 1]!);
  }

  async function submit() {
    if (!consent) return showError(child ? "The parent or guardian must tick the box to agree." : "Tick the box so the clinic can use these details.");
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    key.current ??= uuid();
    let leaving = false;
    try {
      const r = await fetch("/api/appointments", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(20_000),
        body: JSON.stringify({ key: key.current, treatment: treatment!.id, urgent, dentist, start: time, ...form.getValues(), consent }),
      });
      const body = (await r.json()) as { token?: string; problem?: string; message?: string };
      if (r.status === 201 && body.token) { leaving = true; router.push(`/booking/${body.token}?new=1`); return; }
      const text = body.message ?? "Your request was not saved. Try again.";
      if (body.problem === "taken" || body.problem === "closed") { void slots.reload(); go("time"); setProblem({ text }); }
      else if (body.problem === "dentist") { go("dentist"); setProblem({ text }); }
      else setProblem({ text, token: body.token, retry: !body.token });
    } catch {
      setProblem({ text: "We could not reach the clinic, so we cannot say yet if this was saved. Your details are still here. Trying again will not send it twice.", retry: true });
    } finally {
      if (!leaving) { busy.current = false; setSaving(false); }
    }
  }

  const index = steps.indexOf(step);
  const label = step === "review" && saving ? "Sending request" : nextLabel[step];
  const errors = form.formState.errors;
  const summary = (
    <dl className="flex flex-col gap-3">
      <div><dt className="text-base text-muted-foreground">Reason</dt><dd className="text-lg leading-tight font-bold">{treatment ? (urgent ? "Urgent check-up" : treatment.name) : "Not chosen yet"}</dd></div>
      <div><dt className="text-base text-muted-foreground">Dentist</dt><dd className="font-bold">{dentistName ?? "Not chosen yet"}</dd></div>
      <div><dt className="text-base text-muted-foreground">Time</dt><dd className="num font-bold">{chosen ? `${formatLongDay(chosen.start)}, ${formatTime(chosen.start)}` : "Not chosen yet"}</dd></div>
      {treatment?.price && <div className="border-t pt-3"><dt className="sr-only">Price</dt><dd className="num text-xl leading-tight font-bold">{priceText(treatment.price)}</dd><dd className="mt-1 text-base text-muted-foreground">{treatment.price.kind === "from" ? PRICE_NOTE : "You get a written cost after the examination."}</dd></div>}
    </dl>
  );

  return (
    <div className="wrap grid gap-x-16 pt-5 pb-36 md:grid-cols-[1fr_20rem] md:pt-10 md:pb-20">
      <div className="min-w-0">
        <StepBar index={index} total={steps.length} saving={saving} />
        <m.div key={step} initial={moved.current ? { x: forward ? 24 : -24 } : false} animate={{ x: 0 }} transition={{ duration: 0.22 }}>
          <h1 ref={heading} tabIndex={-1} className="heading mt-2 mb-5 outline-none">{titles[step]}</h1>
          {problem && (
            <div role="alert" className="mb-5 flex flex-col items-start gap-3 rounded-lg border-2 border-destructive bg-destructive-tint p-4">
              <p className="font-medium">{problem.text}</p>
              {problem.token && <a href={`/booking/${problem.token}`} className={buttonVariants({ variant: "outline", size: "sm" })}>Open the saved request</a>}
              {problem.retry && <div className="flex flex-wrap gap-2"><Button size="sm" onClick={next}>Try again</Button><ContactLink kind="whatsapp" className={buttonVariants({ variant: "outline", size: "sm" })}>Ask on WhatsApp</ContactLink></div>}
            </div>
          )}

          {step === "reason" && (
            <div data-focus-on-error={error ? "" : undefined}>
              {error && <div className="mb-3"><FieldError id="reason-error">{error}</FieldError></div>}
              <RadioGroup value={reason ?? ""} onValueChange={(v) => { setReason(v as Reason); setTime(null); setError(null); }} aria-label="Reason for the visit" className="gap-6">
                <div>
                  <label className={cn(option, "bg-gum")}><RadioGroupItem value="urgent" /><span className="flex-1 leading-tight"><strong className="block text-lg">Pain, swelling or a broken tooth</strong><span className="text-base">Something urgent</span></span></label>
                  {urgent && <UrgentHelp urgent={site.urgent} phone={site.phone} className="mt-3" />}
                </div>
                {site.groups.map((g) => (
                  <div key={g.id} role="group" aria-label={g.name}><h2 className="mb-2 font-bold">{g.name}</h2>
                    <div className="grid gap-2 lg:grid-cols-2">{site.treatments.filter((t) => t.group === g.id).map((t) => (
                      <label key={t.id} className={option}><RadioGroupItem value={t.id} /><span className="min-w-0 flex-1 leading-tight"><strong className="block text-lg leading-tight">{t.name}</strong><span className="text-base text-muted-foreground">{t.clinical}</span></span><ToothArt id={t.id} className="size-14 shrink-0 rounded-xl bg-gum" /></label>
                    ))}</div></div>
                ))}
              </RadioGroup>
            </div>
          )}

          {step === "dentist" && (
            <div data-focus-on-error={error ? "" : undefined} className="max-w-xl">
              {lost && <p role="status" className="mb-4 rounded-lg bg-mint p-3 font-medium">{lost.name} does not do this treatment. Choose from the dentists below.</p>}
              {error && <div className="mb-3"><FieldError id="dentist-error">{error}</FieldError></div>}
              <RadioGroup value={dentist ?? ""} onValueChange={(v) => { setWanted(String(v)); setTime(null); setError(null); }} aria-label="Dentist" className="gap-3">
                <label className={option}><RadioGroupItem value={ANY} /><span className="flex-1 leading-snug"><strong className="block text-lg">Any available dentist</strong><span className="text-muted-foreground">Shows the most free times</span></span></label>
                {able.map((d) => <label key={d.id} className={option}><RadioGroupItem value={d.id} /><span className="flex-1 leading-snug"><strong className="block text-lg">{d.name}</strong><span className="text-muted-foreground">Speaks {d.languages.join(", ")}</span></span><DentistArt n={site.dentists.indexOf(d)} className="h-20 w-18 shrink-0 rounded-xl" /></label>)}
              </RadioGroup>
            </div>
          )}

          {step === "time" && <TimeStep slots={slots} time={time} error={error} onPick={(t) => { setTime(t); setError(null); }} dentist={dentist === ANY ? "No dentist" : dentistName ?? "The dentist"} />}

          {step === "details" && (
            <form method="post" noValidate className="flex max-w-xl flex-col gap-6" onSubmit={(e) => { e.preventDefault(); void next(); }}>
              <TextInput form={form} name="name" label="Patient's full name" autoComplete="name" />
              <TextInput form={form} name="mobile" label="Mobile number" hint="The clinic calls this number about the appointment." type="tel" inputMode="tel" autoComplete="tel" maxLength={16} />
              <Choice legend="Have you been here before?" error={errors.visit?.message} value={form.watch("visit")} onChange={(v) => form.setValue("visit", v as Details["visit"], { shouldValidate: true })} options={[["new", "No, first visit"], ["returning", "Yes"]]} />
              <Choice legend="Is the patient under 18?" error={errors.age?.message} value={form.watch("age")} onChange={(v) => { form.setValue("age", v as Details["age"], { shouldValidate: true }); setConsent(false); }} options={[["adult", "No"], ["under18", "Yes"]]} />
              {child && <TextInput form={form} name="guardian" label="Parent or guardian's full name" hint="This person must agree on the next page, and come to the visit." autoComplete="off" />}
              <Field id="note" label="Note for the clinic (optional)" hint="For example, a good time to call. Please do not write medical details here. Tell the dentist in person." error={errors.note?.message}>
                <textarea id="note" rows={3} maxLength={300} className={cn(inputClass, "py-3")} aria-invalid={!!errors.note} aria-describedby={describe("note", true, !!errors.note)} {...form.register("note")} />
              </Field>
              <button type="submit" className="sr-only" tabIndex={-1} aria-hidden>Continue</button>
            </form>
          )}

          {step === "review" && treatment && (
            <div className="flex max-w-xl flex-col gap-6">
              <dl>
                <ReviewRow label="Reason" onEdit={() => go("reason")}>{urgent ? "Urgent check-up" : treatment.name}{treatment.price && <span className="num block font-normal">{priceText(treatment.price)}</span>}</ReviewRow>
                <ReviewRow label="Dentist" onEdit={() => go("dentist")}>{dentistName}</ReviewRow>
                <ReviewRow label="When" onEdit={() => go("time")}>{chosen ? <>{formatLongDay(chosen.start)}<br />{formatTime(chosen.start)}</> : "Choose a time"}</ReviewRow>
                <ReviewRow label="Patient" onEdit={() => go("details")}>{form.getValues("name")}<br /><span className="num">{form.getValues("mobile")}</span>{child && <><br />Guardian: {form.getValues("guardian")}</>}</ReviewRow>
              </dl>
              {treatment.price?.kind === "from" && <p className="text-base text-muted-foreground">{PRICE_NOTE}</p>}
              <div data-focus-on-error={error ? "" : undefined}>
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-input bg-surface p-4 leading-snug has-aria-invalid:border-destructive has-data-checked:border-primary has-data-checked:bg-tint">
                  <Checkbox checked={consent} onCheckedChange={(v) => { setConsent(v); setError(null); }} aria-invalid={!!error} aria-describedby={error ? "consent-error" : undefined} />
                  <span>{child ? <>I am {form.getValues("guardian")}, the patient&apos;s parent or guardian. {site.name} may use these details to arrange this appointment.</> : <>{site.name} may use these details to arrange this appointment.</>}</span>
                </label>
                <div className="mt-2"><FieldError id="consent-error">{error}</FieldError></div>
                <a href="/privacy" target="_blank" className={buttonVariants({ variant: "link", size: "sm", className: "px-0" })}>Read how details are used<span className="sr-only"> (opens a new tab)</span></a>
              </div>
              <p>The clinic holds this time for you, then confirms it.</p>
            </div>
          )}
        </m.div>
      </div>

      <aside aria-label="Your visit" className="max-md:hidden"><div className="sticky top-6 rounded-2xl bg-mint p-5">{summary}<NextButton label={label} saving={saving} onClick={next} className="mt-5 w-full" /></div></aside>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-surface px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden">
        <div className="flex items-center gap-2">
          <Drawer>
            <DrawerTrigger className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left active:bg-tint">
              <span className="min-w-0 flex-1 leading-tight"><span className="block truncate font-bold">{treatment ? (urgent ? "Urgent check-up" : treatment.name) : "Your visit"}</span><span className="num block truncate text-[0.9375rem] text-muted-foreground">{chosen ? `${formatLongDay(chosen.start).split(",")[0]}, ${formatTime(chosen.start)}` : treatment?.price?.kind === "from" ? priceText(treatment.price)!.replace("Starting from", "From") : "See summary"}</span></span>
              <ChevronUp aria-hidden className="size-5 shrink-0 text-muted-foreground" /><span className="sr-only">Show your visit</span>
            </DrawerTrigger>
            <DrawerContent><div className="overflow-y-auto p-4 pb-6"><DrawerTitle className="mb-4 text-xl font-bold">Your visit</DrawerTitle>{summary}<DrawerClose className={buttonVariants({ variant: "outline", className: "mt-5 w-full" })}>Close and continue</DrawerClose></div></DrawerContent>
          </Drawer>
          <NextButton label={label} saving={saving} onClick={next} />
        </div>
      </div>
    </div>
  );
}

function Choice({ legend, options, value, onChange, error }: { legend: string; options: [string, string][]; value: string; onChange: (v: string) => void; error?: string }) {
  const id = legend.replace(/\W+/g, "-").toLowerCase();
  return (
    <div data-focus-on-error={error ? "" : undefined}>
      <p id={id} className="mb-1.5 text-[1.0625rem] font-bold">{legend}</p>
      <RadioGroup value={value} onValueChange={(v) => onChange(String(v))} aria-labelledby={id} aria-describedby={error ? `${id}-error` : undefined} aria-required className="grid-cols-2">
        {options.map(([v, l]) => <label key={v} className="flex min-h-13 cursor-pointer items-center gap-3 rounded-xl border-2 border-input bg-surface px-3 leading-tight font-medium has-data-checked:border-primary has-data-checked:bg-tint"><RadioGroupItem value={v} aria-invalid={!!error} />{l}</label>)}
      </RadioGroup>
      <div className="mt-1.5"><FieldError id={`${id}-error`}>{error}</FieldError></div>
    </div>
  );
}

function TimeStep({ slots, time, error, onPick, dentist }: { slots: ReturnType<typeof useDays<Times>>; time: string | null; error: string | null; onPick: (start: string) => void; dentist: string }) {
  const [picked, setPicked] = useState<string | null>(null);
  if (slots.status === "loading") return <TimesLoading />;
  if (slots.status !== "ready")
    return <div role="alert" className="flex flex-col items-start gap-3 rounded-lg border-2 border-destructive bg-destructive-tint p-4"><p><strong>The times did not load.</strong> Check your internet connection. Your choices are still here.</p><Button onClick={slots.reload}>Load times again</Button></div>;
  const today = indiaDay(new Date());
  const wanted = picked ?? (time ? indiaDay(new Date(time)) : null);
  const day = slots.days.find((d) => d.day === wanted) ?? slots.days.find((d) => d.times.length) ?? slots.days[0]!;
  const later = slots.days.find((d) => d.day > day.day && d.times.length);
  const before = (t: string, h: string) => t < new Date(`${day.day}T${h}:00+05:30`).toISOString();
  const groups = [["Morning", day.times.filter((t) => before(t.start, "12:00"))], ["Afternoon", day.times.filter((t) => !before(t.start, "12:00") && before(t.start, "16:00"))], ["Evening", day.times.filter((t) => !before(t.start, "16:00"))]] as const;
  return (
    <div className="flex flex-col gap-6">
      <DayPicker today={today} value={day.day} onChange={setPicked} days={slots.days.map((d) => ({ day: d.day, note: d.times.length ? undefined : d.work ? "Full" : "Closed" }))} />
      <div data-focus-on-error={error ? "" : undefined}>
        {error && <div className="mb-3"><FieldError id="time-error">{error}</FieldError></div>}
        {day.times.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-2xl bg-mint p-5"><p><strong>{day.work ? "No times left on this day." : `${dentist} is not here on this day.`}</strong> Choose another day above.</p>{later && <Button size="sm" onClick={() => setPicked(later.day)}>Go to {formatLongDay(`${later.day}T06:00:00Z`)}</Button>}</div>
        ) : (
          <RadioGroup key={day.day} value={day.times.some((t) => t.start === time) ? time! : ""} onValueChange={(v) => onPick(String(v))} aria-label={`Free times on ${formatLongDay(`${day.day}T06:00:00Z`)}`} className="gap-5">
            {groups.map(([name, list]) => list.length > 0 && (
              <div key={name} role="group" aria-label={name}><h2 className="mb-2 font-bold">{name}</h2>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{list.map((t) => (
                  <label key={t.start} className="num relative flex min-h-13 cursor-pointer items-center justify-center rounded-xl border-2 border-transparent bg-surface px-1 text-center font-bold shadow-[0_2px_0_var(--border)] transition-colors duration-150 hover:border-foreground has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-data-checked:border-primary has-data-checked:bg-primary has-data-checked:text-primary-foreground"><RadioGroupItem value={t.start} className="pointer-events-none absolute size-px opacity-0" />{formatTime(t.start)}</label>
                ))}</div></div>
            ))}
          </RadioGroup>
        )}
      </div>
    </div>
  );
}
