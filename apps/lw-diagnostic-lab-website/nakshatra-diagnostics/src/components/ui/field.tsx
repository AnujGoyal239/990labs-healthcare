import { CircleAlert } from "lucide-react";
import { cn } from "cn";
import { Label } from "@/components/ui/label";

/** Label, optional hint, control and error, joined for screen readers through matching ids. */
export function Field({ id, label, hint, error, className, children }: {
  id: string; label: string; hint?: string; error?: string; className?: string; children: React.ReactNode;
}) {
  return (
    <div data-slot="field" className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id} className="text-[1.0625rem] font-bold">{label}</Label>
      {hint && <p id={`${id}-hint`} className="text-base text-muted-foreground">{hint}</p>}
      {children}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

export function FieldError({ id, children }: { id: string; children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="flex items-start gap-1.5 text-base font-medium text-destructive">
      <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export const describe = (id: string, hint: boolean, error: boolean) =>
  [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
