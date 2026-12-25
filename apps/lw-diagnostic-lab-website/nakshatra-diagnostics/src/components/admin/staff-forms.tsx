"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, FieldError, describe } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { send } from "./api";

const password = z.string().min(12, "Use 12 characters or more").max(200, "Use 200 characters or fewer");
const addSchema = z.object({ email: z.email("Enter an email address, for example name@lab.in"), password });
const changeSchema = z.object({ current: z.string().min(1, "Enter your current password"), next: password });

export function AddStaff() {
  const router = useRouter();
  const [failed, setFailed] = useState<string | null>(null);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(addSchema), defaultValues: { email: "", password: "" } });
  return (
    <form method="post" noValidate className="flex flex-col gap-4" onSubmit={handleSubmit(async (v) => {
      setFailed(null);
      const r = await send("/api/admin/staff", { action: "add", ...v });
      if (!r.ok) return setFailed(r.message);
      toast("Staff login added"); reset(); router.refresh();
    })}>
      <Field id="staff-email" label="Email" error={errors.email?.message}><Input id="staff-email" type="email" autoComplete="off" aria-invalid={!!errors.email} aria-describedby={describe("staff-email", false, !!errors.email)} {...register("email")} /></Field>
      <Field id="staff-password" label="First password" hint="12 characters or more. Ask them to change it after they log in." error={errors.password?.message}><Input id="staff-password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} aria-describedby={describe("staff-password", true, !!errors.password)} {...register("password")} /></Field>
      {failed && <FieldError id="staff-failed">{failed}</FieldError>}
      <Button type="submit" className="self-start" aria-disabled={isSubmitting}>Add login</Button>
    </form>
  );
}

export function ChangePassword() {
  const [failed, setFailed] = useState<string | null>(null);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(changeSchema), defaultValues: { current: "", next: "" } });
  return (
    <form method="post" noValidate className="flex flex-col gap-4" onSubmit={handleSubmit(async (v) => {
      setFailed(null);
      const r = await send("/api/admin/staff", { action: "password", ...v });
      if (!r.ok) return setFailed(r.message);
      toast("Password changed. Other devices are logged out."); reset();
    })}>
      <Field id="current" label="Current password" error={errors.current?.message}><Input id="current" type="password" autoComplete="current-password" aria-invalid={!!errors.current} aria-describedby={describe("current", false, !!errors.current)} {...register("current")} /></Field>
      <Field id="next" label="New password" hint="12 characters or more." error={errors.next?.message}><Input id="next" type="password" autoComplete="new-password" aria-invalid={!!errors.next} aria-describedby={describe("next", true, !!errors.next)} {...register("next")} /></Field>
      {failed && <FieldError id="password-failed">{failed}</FieldError>}
      <Button type="submit" className="self-start" aria-disabled={isSubmitting}>Change password</Button>
    </form>
  );
}

export function RemoveStaff({ id, email }: { id: string; email: string }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  if (!asking) return <Button variant="link" size="sm" onClick={() => setAsking(true)}>Remove<span className="sr-only"> {email}</span></Button>;
  return (
    <span className="flex flex-wrap items-center gap-2"><span role="status" className="font-bold">Remove this login?</span>
      <Button size="sm" onClick={async () => { const r = await send("/api/admin/staff", { action: "remove", id }); toast(r.ok ? "Login removed" : r.message); setAsking(false); router.refresh(); }}>Yes, remove</Button>
      <Button size="sm" variant="outline" onClick={() => setAsking(false)}>Keep</Button></span>
  );
}
