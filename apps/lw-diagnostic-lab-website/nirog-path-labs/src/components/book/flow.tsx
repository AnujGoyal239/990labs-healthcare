"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ChevronUp, LoaderCircle } from "lucide-react";
import * as m from "motion/react-m";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { detailsSchema, pinField } from "@/lib/booking-schema";
import { countTests } from "@/lib/cart";
import { rupees } from "@/lib/money";
import { formatDay, formatLongDay, formatRange, indiaDay, addDays } from "@/lib/time";
import type { DayView } from "@/server/slots";
import { useSlots } from "@/lib/use-slots";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Drawer, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { Field, FieldError, describe } from "@/components/ui/field";
import { Input, inputClass } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ContactLink } from "@/components/site/contact";
import { useCart, useSite } from "@/components/site/provider";
import { PackageRow, TestFinder } from "@/components/site/test-list";
import { Total } from "@/components/site/total";
import { HomeArt, LabArt } from "@/components/site/place-art";
import { PriceLines, Summary } from "./summary";

const steps = ["tests", "place", "time", "details", "review"] as const;
type Step = (typeof steps)[number];
const titles: Record<Step, string> = {
  tests: "Which tests do you need?", place: "Where should we take the sample?", time: "When suits you?",
  details: "Who is the test for?", review: "Check and confirm",
};
const nextLabel: Record<Step, string> = { tests: "Choose place", place: "Choose time", time: "Enter details", details: "Check booking", review: "Confirm booking" };

type Details = { name: string; age: string; mobile: string; address: string };
type Problem = { text: string; token?: string; retry?: boolean } | null;

export function BookingFlow() {
  const site = useSite();
  const cart = useCart();
  const { mode, pin, slotId, items, labOnly, patch } = cart;
  const router = useRouter();
  const [step, setStep] = useState<Step>("tests");
  const [forward, setForward] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [problem, setProblem] = useState<Problem>(null);
  const [consent, setConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const key = useRef<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const slots = useSlots(step === "tests" ? null : mode);
  const form = useForm<Details>({
    resolver: async (v, c, o) => zodResolver(detailsSchema(mode ?? "lab"))(v, c, o) as never,
    defaultValues: { name: "", age: "", mobile: "", address: "" }, mode: "onTouched",
  });

  const chosen = slots.days?.flatMap((d) => d.slots).find((s) => s.id === slotId && s.state === "open");
  const area = site.areas.find((a) => a.pin === pin);

  const go = useCallback((to: Step, push = true) => {
    setStep((from) => { setForward(steps.indexOf(to) > steps.indexOf(from)); return to; });
    setError(null);
    moved.current = true;
    if (push) window.history.pushState({ ...window.history.state, lwStep: to }, "");
  }, []);

  // The phone's back button goes to the previous step instead of leaving the page.
  useEffect(() => {
    const back = (e: PopStateEvent) => {
      const to = (e.state?.lwStep ?? "tests") as Step;
      if (window.location.pathname === "/book") { setProblem(null); go(to, false); }
    };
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
    if (s === "tests") return items.length ? null : "Add at least one test to continue.";
    if (s === "place") {
      if (!mode) return "Choose home collection or a lab visit.";
      if (mode === "lab") return null;
      if (labOnly.length) return `${labOnly.map((t) => t.short).join(" and ")} can only be done at the lab. Choose a lab visit, or remove it.`;
      const p = pinField.safeParse(pin);
      if (!p.success) return p.error.issues[0]!.message;
      return area ? null : "We do not collect from this PIN code yet. Choose a lab visit instead.";
    }
    if (s === "time") return chosen ? null : slots.status === "ready" ? "Choose a free time to continue." : "Wait for the times to load, then choose one.";
    return null;
  };

  const showError = (text: string) => {
    setError(text);
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>("[data-focus-on-error] input:not([aria-hidden]), [data-focus-on-error] button, [data-focus-on-error] [role=radio]");
      el?.focus();
      el?.scrollIntoView({ block: "center" });
    });
  };

  async function next() {
    setProblem(null);
    // Earlier steps are checked too, because tests can be changed from the summary at any time.
    for (const s of steps.slice(0, steps.indexOf(step) + 1)) {
      const gap = missing(s);
      if (gap) { if (s !== step) go(s); showError(gap); return; }
      if (s === "details" && !(await form.trigger(undefined, { shouldFocus: true }))) { if (step !== s) go(s); return; }
    }
    if (step === "review") return submit();
    go(steps[steps.indexOf(step) + 1]!);
  }

  async function submit() {
    if (!consent) return showError("Tick the box so the lab can use these details for your booking.");
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    key.current ??= crypto.randomUUID?.() ?? uuid();
    const v = form.getValues();
    let leaving = false;
    try {
      const r = await fetch("/api/bookings", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(20_000),
        body: JSON.stringify({ key: key.current, mode, items, slotId, name: v.name, age: v.age, mobile: v.mobile, consent, ...(mode === "home" && { pin, address: v.address }) }),
      });
      const body = (await r.json()) as { token?: string; problem?: string; message?: string };
      if (r.status === 201 && body.token) {
        leaving = true;
        router.push(`/booking/${body.token}?new=1`);
        return;
      }
      const text = body.message ?? "Your booking was not saved. Try again.";
      if (body.problem === "slot_full" || body.problem === "slot_closed") {
        // The old choice stays, so the same day opens again. It no longer counts as chosen once it is full.
        void slots.reload();
        go("time");
        setProblem({ text });
      } else if (body.problem === "pin" || body.problem === "home_not_allowed") { go("place"); setProblem({ text }); }
      else if (body.problem === "items") { go("tests"); setProblem({ text }); }
      else setProblem({ text, token: body.token, retry: !body.token });
    } catch {
      setProblem({ text: "We could not reach the lab, so we cannot say yet if this was saved. Your details are still here. Trying again will not book twice.", retry: true });
    } finally {
      if (!leaving) { busy.current = false; setSaving(false); }
    }
  }

  const index = steps.indexOf(step);
  const label = step === "review" ? (saving ? "Saving your booking" : nextLabel.review) : nextLabel[step];

  return (
    <div className="wrap grid gap-x-16 pt-5 pb-36 md:grid-cols-[1fr_22rem] md:pt-10 md:pb-20">
      <div className="min-w-0">
        <div className="flex min-h-11 items-center gap-2">
          {index > 0 && <Button variant="ghost" size="sm" className="-ml-3" onClick={() => window.history.back()} disabled={saving}><ArrowLeft aria-hidden />Back</Button>}
          <p className="text-base text-muted-foreground">Step {index + 1} of {steps.length}</p>
          <span aria-hidden className="ml-auto flex w-28 gap-1">
            {steps.map((s, i) => <span key={s} className="h-1.5 flex-1 overflow-hidden rounded-full bg-border"><span className={cn("block h-full origin-left bg-primary transition-transform duration-300", i > index && "scale-x-0")} /></span>)}
          </span>
        </div>

        <m.div key={step} initial={moved.current ? { x: forward ? 24 : -24 } : false} animate={{ x: 0 }} transition={{ duration: 0.22 }}>
          <h1 ref={heading} tabIndex={-1} className="heading mt-2 mb-5 outline-none">{titles[step]}</h1>

          {problem && (
            <div role="alert" className="mb-5 flex flex-col items-start gap-3 rounded-lg border-2 border-destructive bg-destructive-tint p-4">
              <p className="font-medium">{problem.text}</p>
              {problem.token && <a href={`/booking/${problem.token}`} className={buttonVariants({ variant: "outline", size: "sm" })}>Open the saved booking</a>}
              {problem.retry && (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={next}>Try again</Button>
                  <ContactLink kind="whatsapp" className={buttonVariants({ variant: "outline", size: "sm" })}>Ask on WhatsApp</ContactLink>
                </div>
              )}
            </div>
          )}

          {step === "tests" && <TestsStep error={error} />}
          {step === "place" && <PlaceStep error={error} onChange={() => setError(null)} />}
          {step === "time" && <TimeStep slots={slots} error={error} onChange={() => setError(null)} />}

          {step === "details" && (
            <form noValidate className="flex max-w-xl flex-col gap-5" onSubmit={(e) => { e.preventDefault(); void next(); }}>
              <Text form={form} name="name" label="Patient's full name" autoComplete="name" />
              <Text form={form} name="age" label="Age in years" inputMode="numeric" maxLength={3} className="[&_input]:w-28" />
              <Text form={form} name="mobile" label="Mobile number" hint="The lab calls this number about the booking." type="tel" inputMode="tel" autoComplete="tel" maxLength={16} />
              {mode === "home" && (
                <Field id="address" label="Address for collection" hint={`House number, street and landmark in ${area?.name ?? site.city}, ${pin}`} error={form.formState.errors.address?.message}>
                  <textarea id="address" rows={3} autoComplete="street-address" className={cn(inputClass, "py-3")} aria-invalid={!!form.formState.errors.address} aria-describedby={describe("address", true, !!form.formState.errors.address)} {...form.register("address")} />
                </Field>
              )}
              <button type="submit" className="sr-only" tabIndex={-1} aria-hidden>Continue</button>
            </form>
          )}

          {step === "review" && (
            <div className="flex max-w-xl flex-col gap-6">
              <dl>
                <Row label="When" onEdit={() => go("time")}>{chosen ? <>{formatLongDay(chosen.start)}<br />{formatRange(chosen.start, chosen.end)}</> : "Choose a time"}</Row>
                <Row label="Where" onEdit={() => go("place")}>{mode === "home" ? <>Home collection<br />{form.getValues("address")}, {pin}</> : <>Lab visit<br />{site.address.join(", ")}</>}</Row>
                <Row label="Patient" onEdit={() => go("details")}>{form.getValues("name")}, {form.getValues("age")} years<br /><span className="num">{form.getValues("mobile")}</span></Row>
              </dl>
              <section aria-label="Price"><PriceLines /></section>
              <div data-focus-on-error={error ? "" : undefined}>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border-2 border-input bg-surface p-4 leading-snug has-aria-invalid:border-destructive has-data-checked:border-primary has-data-checked:bg-tint">
                  <Checkbox checked={consent} onCheckedChange={(v) => { setConsent(v); setError(null); }} aria-invalid={!!error} aria-describedby={error ? "consent-error" : undefined} />
                  <span>{site.name} may use these details to arrange this booking.</span>
                </label>
                <div className="mt-2"><FieldError id="consent-error">{error}</FieldError></div>
                <a href="/privacy" target="_blank" className={buttonVariants({ variant: "link", size: "sm", className: "px-0" })}>Read how details are used<span className="sr-only"> (opens a new tab)</span></a>
              </div>
            </div>
          )}
        </m.div>
      </div>

      <aside aria-label="Your booking" className="max-md:hidden">
        <div className="sticky top-6 rounded-lg border bg-surface p-5">
          <Summary />
          <NextButton label={label} saving={saving} onClick={next} className="mt-5 w-full" />
        </div>
      </aside>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-surface px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden">
        <div className="flex items-center gap-2">
          <Drawer>
            <DrawerTrigger className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left active:bg-tint">
              <span className="flex flex-col leading-tight">
                <Total paise={cart.total} className="text-xl font-bold" />
                <span className="text-[0.9375rem] text-muted-foreground">{countTests(cart.tests.length)}</span>
              </span>
              <ChevronUp aria-hidden className="size-5 text-muted-foreground" /><span className="sr-only">Show your booking</span>
            </DrawerTrigger>
            <DrawerContent>
              <div className="overflow-y-auto p-4 pb-6">
                <DrawerTitle className="mb-4 text-xl font-bold">Your booking</DrawerTitle>
                <Summary />
                <DrawerClose className={buttonVariants({ variant: "outline", className: "mt-5 w-full" })}>Close and continue</DrawerClose>
              </div>
            </DrawerContent>
          </Drawer>
          <NextButton label={label} saving={saving} onClick={next} />
        </div>
      </div>
    </div>
  );
}

function NextButton({ label, saving, onClick, className }: { label: string; saving: boolean; onClick: () => void; className?: string }) {
  return <Button className={className} aria-disabled={saving} onClick={() => { if (!saving) onClick(); }}>{saving && <LoaderCircle aria-hidden className="animate-spin" />}{label}</Button>;
}

function Row({ label, onEdit, children }: { label: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 border-b py-3 first:border-t">
      <dt className="w-16 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 flex-1 font-medium break-words">{children}</dd>
      <dd><button type="button" onClick={onEdit} className="-my-1.5 min-h-11 px-1 font-bold text-brand-text underline underline-offset-4">Change<span className="sr-only"> {label.toLowerCase()}</span></button></dd>
    </div>
  );
}

function Text({ form, name, label, hint, className, ...input }: { form: UseFormReturn<Details>; name: keyof Details; label: string; hint?: string } & Omit<React.ComponentProps<"input">, "form" | "name">) {
  const error = form.formState.errors[name]?.message;
  return (
    <Field id={name} label={label} hint={hint} error={error} className={className}>
      <Input id={name} aria-required aria-invalid={!!error} aria-describedby={describe(name, !!hint, !!error)} {...input} {...form.register(name)} />
    </Field>
  );
}

function TestsStep({ error }: { error: string | null }) {
  const site = useSite();
  const { items } = useCart();
  return (
    <div className="flex flex-col gap-8">
      <div data-focus-on-error={error ? "" : undefined}>
        {error && !items.length && <div className="mb-3"><FieldError id="tests-error">{error}</FieldError></div>}
        <TestFinder all />
      </div>
      <section aria-labelledby="packages"><h2 id="packages" className="text-xl font-bold">Packages</h2><ul>{site.packages.map((p) => <PackageRow key={p.id} pack={p} />)}</ul></section>
    </div>
  );
}

const option = "flex cursor-pointer items-center gap-3 rounded-xl border-2 border-transparent bg-surface p-4 shadow-[0_2px_0_var(--border)] transition-colors duration-150 hover:border-foreground has-data-checked:border-primary has-data-checked:bg-tint";

function PlaceStep({ error, onChange }: { error: string | null; onChange: () => void }) {
  const site = useSite();
  const { mode, pin, patch, labOnly, remove, items } = useCart();
  const complete = /^\d{6}$/.test(pin);
  const area = site.areas.find((a) => a.pin === pin);
  const unserved = mode === "home" && complete && !area;
  const pick = (v: "home" | "lab") => { patch({ mode: v, slotId: null }); onChange(); };
  const single = labOnly.filter((t) => items.some((i) => i.type === "test" && i.id === t.id));
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <div data-focus-on-error={error && !mode ? "" : undefined}>
        <RadioGroup value={mode ?? ""} onValueChange={(v) => pick(v as "home" | "lab")} aria-label="Where to take the sample" className="gap-3">
          <label className={option}>
            <RadioGroupItem value="home" className="mt-0.5" />
            <span className="flex-1"><strong className="block text-lg leading-snug">At home</strong><span className="text-muted-foreground">We come to you. {rupees(site.fee)} for the visit.</span></span>
            <HomeArt className="h-20 w-24 shrink-0" />
          </label>
          <label className={option}>
            <RadioGroupItem value="lab" className="mt-0.5" />
            <span className="flex-1"><strong className="block text-lg leading-snug">At the lab</strong><span className="text-muted-foreground">{site.address.join(", ")}</span></span>
            <LabArt className="h-20 w-24 shrink-0" />
          </label>
        </RadioGroup>
      </div>
      {error && !mode && <FieldError id="place-error">{error}</FieldError>}

      {mode === "home" && labOnly.length > 0 && (
        <div role="alert" className="flex flex-col items-start gap-3 rounded-lg border-2 border-foreground bg-surface p-4">
          <p><strong>{labOnly.map((t) => t.name).join(" and ")} can only be done at the lab.</strong></p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => pick("lab")}>Visit the lab instead</Button>
            {single.map((t) => <Button key={t.id} size="sm" variant="outline" onClick={() => { remove({ type: "test", id: t.id }); onChange(); }}>Remove {t.short}</Button>)}
          </div>
        </div>
      )}

      {mode === "home" && (
        <div data-focus-on-error={error && !labOnly.length ? "" : undefined}>
          <Field id="pin" label="PIN code for collection" error={!labOnly.length && !unserved ? (error ?? undefined) : undefined}>
            <Input id="pin" className="w-40" inputMode="numeric" autoComplete="postal-code" maxLength={6} value={pin} aria-invalid={unserved || (!!error && !labOnly.length)} aria-describedby={unserved ? "pin-result" : describe("pin", false, !!error)} onChange={(e) => { patch({ pin: e.target.value.replace(/\D/g, "") }); onChange(); }} />
          </Field>
          <div id="pin-result" role="status" className="mt-3">
            {complete && area && <p className="font-bold text-brand-text">Yes, we come to {area.name}.</p>}
            {unserved && (
              <div className="flex flex-col items-start gap-3 rounded-lg border-2 border-foreground bg-surface p-4">
                <p><strong>We do not collect from {pin} yet.</strong> You can visit the lab, or ask us on WhatsApp.</p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => pick("lab")}>Visit the lab instead</Button>
                  <ContactLink kind="whatsapp" text={`Hello ${site.name}, can you collect from PIN code ${pin}?`} className={buttonVariants({ variant: "outline", size: "sm" })}>Ask on WhatsApp</ContactLink>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function TimeStep({ slots, error, onChange }: { slots: ReturnType<typeof useSlots>; error: string | null; onChange: () => void }) {
  const { mode, slotId, patch } = useCart();
  const site = useSite();
  const [picked, setPicked] = useState<string | null>(null);
  const today = indiaDay(new Date());

  if (slots.status === "loading")
    return (
      <div aria-busy className="flex flex-col gap-5">
        <p role="status" className="sr-only">Loading free times</p>
        <div className="flex gap-2 overflow-hidden">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="skeleton h-[4.75rem] w-[4.75rem] shrink-0" />)}</div>
        <div className="grid grid-cols-2 gap-2">{[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className="skeleton h-14" />)}</div>
      </div>
    );
  if (slots.status !== "ready")
    return (
      <div role="alert" className="flex flex-col items-start gap-3 rounded-lg border-2 border-destructive bg-destructive-tint p-4">
        <p><strong>The times did not load.</strong> Check your internet connection. Your tests are still here.</p>
        <Button onClick={slots.reload}>Load times again</Button>
      </div>
    );

  const free = (d: DayView) => d.slots.some((s) => s.state === "open");
  const chosenDay = slots.days.find((d) => d.slots.some((s) => s.id === slotId))?.day;
  const day = slots.days.find((d) => d.day === (picked ?? chosenDay)) ?? slots.days.find(free) ?? slots.days[0]!;
  const visible = day.slots.filter((s) => s.state !== "closed");
  const noon = (iso: string) => new Date(iso).getTime() < Date.parse(`${day.day}T12:00:00+05:30`);
  const groups = [["Morning", visible.filter((s) => noon(s.start))], ["Afternoon and evening", visible.filter((s) => !noon(s.start))]] as const;

  return (
    <div className="flex flex-col gap-6">
      <div role="group" aria-label="Day" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:px-0">
        {slots.days.map((d) => {
          const [wd, dm] = formatDay(`${d.day}T06:00:00Z`).split(", ");
          const on = d.day === day.day;
          return (
            <button
              key={d.day} type="button" aria-pressed={on} onClick={() => setPicked(d.day)}
              className={cn("flex min-h-[4.75rem] w-[4.75rem] shrink-0 flex-col items-center justify-center rounded-lg border-2 text-base leading-tight transition-colors duration-150", on ? "border-primary bg-primary text-primary-foreground" : "border-transparent bg-surface shadow-[0_2px_0_var(--border)] hover:border-foreground")}
            >
              <span>{d.day === today ? "Today" : d.day === addDays(today, 1) ? "Tomorrow" : wd}</span>
              <strong className="num">{dm}</strong>
              {!free(d) && <span className="text-sm">{d.slots.length ? "Full" : "Closed"}</span>}
            </button>
          );
        })}
      </div>

      <div data-focus-on-error={error ? "" : undefined}>
        {error && <div className="mb-3"><FieldError id="time-error">{error}</FieldError></div>}
        {visible.length === 0 ? (
          <div className="rounded-lg border-2 border-dashed border-border p-5">
            <p><strong>{day.slots.length ? "No times left on this day." : mode === "home" ? "No home collection on this day." : "The lab is closed on this day."}</strong> Choose another day above.</p>
          </div>
        ) : (
          <RadioGroup key={day.day} value={visible.some((s) => s.id === slotId && s.state === "open") ? slotId! : ""} onValueChange={(v) => { patch({ slotId: String(v) }); onChange(); }} aria-label={`Free times on ${formatLongDay(`${day.day}T06:00:00Z`)}`} className="gap-5">
            {groups.map(([name, list]) => list.length > 0 && (
              <div key={name} role="group" aria-label={name}>
                <h2 className="mb-2 font-bold">{name}</h2>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {list.map((s) => {
                    const full = s.state === "full";
                    return (
                      <label key={s.id} className={cn("relative flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-md border-2 border-transparent bg-surface px-1 shadow-[0_2px_0_var(--border)] text-center leading-tight font-bold transition-colors duration-150 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-data-checked:border-primary has-data-checked:bg-primary has-data-checked:text-primary-foreground", full ? "cursor-not-allowed border-dashed border-input bg-transparent shadow-none font-normal text-muted-foreground" : "hover:border-foreground")}>
                        <RadioGroupItem value={s.id} disabled={full} className="pointer-events-none absolute size-px opacity-0" />
                        <span className={cn("num", full && "line-through")}>{formatRange(s.start, s.end)}</span>
                        {full && <span className="text-base">Full</span>}
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </RadioGroup>
        )}
      </div>
      <p className="text-base text-muted-foreground">{mode === "home" ? `${site.shortName} comes to you during the hour you choose.` : "Come to the lab at any point in the hour you choose."}</p>
    </div>
  );
}

/** For phones on a plain http address, where the browser hides crypto.randomUUID. */
function uuid() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6]! & 15) | 64;
  b[8] = (b[8]! & 63) | 128;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
