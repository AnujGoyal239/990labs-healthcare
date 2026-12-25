"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { FileText, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button, buttonVariants } from "@990labs/core/ui/button";
import { Field, FieldError, describe } from "@990labs/core/ui/field";
import { Input } from "@990labs/core/ui/input";

const schema = z.object({ id: z.string().trim().min(1, "Enter the booking ID"), code: z.string().trim().min(1, "Enter the access code") });

export function ReportForm() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { id: "", code: "" } });
  const [failed, setFailed] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const open = useRef<HTMLAnchorElement>(null);
  useEffect(() => { if (url) open.current?.focus(); }, [url]);

  const submit = handleSubmit(async (v) => {
    setFailed(null);
    setUrl(null);
    try {
      const r = await fetch("/api/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(v), signal: AbortSignal.timeout(15_000) });
      const body = (await r.json()) as { url?: string; message?: string };
      if (r.ok && body.url) setUrl(body.url);
      else setFailed(body.message ?? "The report did not open. Try again.");
    } catch {
      setFailed("The report did not open. Check your internet connection and try again.");
    }
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5">
      <Field id="report-id" label="Booking ID" error={errors.id?.message}>
        <Input id="report-id" autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-invalid={!!errors.id} aria-describedby={describe("report-id", false, !!errors.id)} {...register("id")} />
      </Field>
      <Field id="report-code" label="Access code" error={errors.code?.message}>
        <Input id="report-code" autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-invalid={!!errors.code} aria-describedby={describe("report-code", false, !!errors.code)} {...register("code")} />
      </Field>
      {failed && <FieldError id="report-failed">{failed}</FieldError>}
      <Button type="submit" className="self-start" aria-disabled={isSubmitting}>{isSubmitting && <LoaderCircle aria-hidden className="animate-spin" />}Find my report</Button>
      {url && (
        <div className="flex flex-col items-start gap-3 rounded-lg border-2 border-primary bg-surface p-4">
          <p role="status"><strong>Report found.</strong> This link works for 10 minutes.</p>
          <a ref={open} href={url} target="_blank" rel="noreferrer" className={buttonVariants()}><FileText aria-hidden />Open the sample report (PDF)</a>
        </div>
      )}
    </form>
  );
}
