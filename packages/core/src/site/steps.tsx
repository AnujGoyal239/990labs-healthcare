"use client";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { cn } from "cn";
import { addDays, formatDay } from "../lib/time";
import { Button } from "../ui/button";
import { Field, describe } from "../ui/field";
import { Input } from "../ui/input";

/* Parts for booking forms with several steps. Each app arranges its own steps. */

export function StepBar({ index, total, saving }: { index: number; total: number; saving: boolean }) {
  return (
    <div className="flex min-h-11 items-center gap-2">
      {index > 0 && <Button variant="ghost" size="sm" className="-ml-3" onClick={() => window.history.back()} disabled={saving}><ArrowLeft aria-hidden />Back</Button>}
      <p className="text-base text-muted-foreground">Step {index + 1} of {total}</p>
      <span aria-hidden className="ml-auto flex w-28 gap-1">
        {Array.from({ length: total }, (_, i) => <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-border"><span className={cn("block h-full origin-left bg-primary transition-transform duration-300", i > index && "scale-x-0")} /></span>)}
      </span>
    </div>
  );
}

export function NextButton({ label, saving, onClick, className }: { label: string; saving: boolean; onClick: () => void; className?: string }) {
  return <Button className={className} aria-disabled={saving} onClick={() => { if (!saving) onClick(); }}>{saving && <LoaderCircle aria-hidden className="animate-spin" />}{label}</Button>;
}

export function ReviewRow({ label, onEdit, children }: { label: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 border-b py-3 first:border-t">
      <dt className="w-16 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 flex-1 font-medium break-words">{children}</dd>
      <dd><button type="button" onClick={onEdit} className="-my-1.5 min-h-11 px-1 font-bold text-brand-text underline underline-offset-4">Change<span className="sr-only"> {label.toLowerCase()}</span></button></dd>
    </div>
  );
}

export function TextInput<T extends FieldValues>({ form, name, label, hint, className, required = true, ...input }: { form: UseFormReturn<T>; name: Path<T>; label: string; hint?: string } & Omit<React.ComponentProps<"input">, "form" | "name">) {
  const error = form.getFieldState(name, form.formState).error?.message;
  return (
    <Field id={name} label={label} hint={hint} error={error} className={className}>
      <Input id={name} aria-required={required} aria-invalid={!!error} aria-describedby={describe(name, !!hint, !!error)} {...input} {...form.register(name)} />
    </Field>
  );
}

/** Moves to the first control marked with data-focus-on-error, after a message appears. */
/** Moves to the first problem on the page, clear of the fixed bar at the bottom of phones. */
export const focusError = () => requestAnimationFrame(() => {
  const el = document.querySelector<HTMLElement>(["[data-focus-on-error] input:not([aria-hidden])", "[data-focus-on-error] button", "[data-focus-on-error] [role=radio]", ...["input:not([aria-hidden])", "textarea", "select"].map((x) => `${x}[aria-invalid=true]`)].join());
  el?.focus();
  el?.scrollIntoView({ block: "center" });
});

/** `note` is shown under a day with nothing free, such as "Full" or "Closed". */
export function DayPicker({ days, today, value, onChange }: { days: { day: string; note?: string }[]; today: string; value: string; onChange: (day: string) => void }) {
  return (
    <div role="group" aria-label="Day" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:px-0">
      {days.map(({ day, note }) => {
        const [wd, dm] = formatDay(`${day}T06:00:00Z`).split(", ");
        const on = day === value;
        return (
          <button
            key={day} type="button" aria-pressed={on} onClick={() => onChange(day)}
            className={cn("flex min-h-[4.75rem] w-[4.75rem] shrink-0 flex-col items-center justify-center rounded-lg border-2 text-base leading-tight transition-colors duration-150", on ? "border-primary bg-primary text-primary-foreground" : "border-transparent bg-surface shadow-[0_2px_0_var(--border)] hover:border-foreground")}
          >
            <span>{day === today ? "Today" : day === addDays(today, 1) ? "Tomorrow" : wd}</span>
            <strong className="num">{dm}</strong>
            {note && <span className="text-sm">{note}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function TimesLoading() {
  return (
    <div aria-busy className="flex flex-col gap-5">
      <p role="status" className="sr-only">Loading free times</p>
      <div className="flex gap-2 overflow-hidden">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="skeleton h-[4.75rem] w-[4.75rem] shrink-0" />)}</div>
      <div className="grid grid-cols-2 gap-2">{[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className="skeleton h-14" />)}</div>
    </div>
  );
}
