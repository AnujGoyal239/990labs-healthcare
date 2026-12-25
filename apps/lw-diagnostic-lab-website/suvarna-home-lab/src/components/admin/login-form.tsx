"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, FieldError, describe } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { send } from "./api";

const schema = z.object({ email: z.string().trim().min(1, "Enter your email"), password: z.string().min(1, "Enter your password") });

export function LoginForm() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <form method="post" noValidate className="flex flex-col gap-5" onSubmit={handleSubmit(async (v) => {
      setFailed(null);
      const r = await send("/api/admin/login", v);
      if (r.ok) window.location.assign("/admin");
      else setFailed(r.message);
    })}>
      <Field id="email" label="Email" error={errors.email?.message}><Input id="email" type="email" autoComplete="username" aria-invalid={!!errors.email} aria-describedby={describe("email", false, !!errors.email)} {...register("email")} /></Field>
      <Field id="password" label="Password" error={errors.password?.message}><Input id="password" type="password" autoComplete="current-password" aria-invalid={!!errors.password} aria-describedby={describe("password", false, !!errors.password)} {...register("password")} /></Field>
      {failed && <FieldError id="login-failed">{failed}</FieldError>}
      <Button type="submit" aria-disabled={isSubmitting}>{isSubmitting ? "Logging in" : "Log in"}</Button>
    </form>
  );
}
