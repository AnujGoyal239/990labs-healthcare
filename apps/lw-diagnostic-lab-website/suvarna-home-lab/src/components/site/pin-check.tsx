"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { pinField } from "@/lib/booking-schema";
import { Button, buttonVariants } from "@990labs/core/ui/button";
import { Field, describe } from "@990labs/core/ui/field";
import { Input } from "@990labs/core/ui/input";
import { useCart, useSite } from "./provider";

export function PinCheck() {
  const site = useSite();
  const { patch } = useCart();
  const [asked, setAsked] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(z.object({ pin: pinField })), defaultValues: { pin: "" } });
  const area = site.areas.find((a) => a.pin === asked);
  return (
    <form noValidate onSubmit={handleSubmit(({ pin }) => { setAsked(pin); if (site.areas.some((a) => a.pin === pin)) patch({ mode: "home", pin }); })}>
      <Field id="home-pin" label="Your PIN code" error={errors.pin?.message}>
        <div className="flex gap-2">
          <Input id="home-pin" inputMode="numeric" autoComplete="postal-code" maxLength={6} aria-invalid={!!errors.pin} aria-describedby={describe("home-pin", false, !!errors.pin)} {...register("pin", { onChange: () => setAsked(null) })} />
          <Button type="submit" variant="outline">Check</Button>
        </div>
      </Field>
      <div role="status" className="mt-3">
        {asked && (area
          ? <p className="flex flex-wrap items-center gap-x-2 gap-y-1"><Check aria-hidden className="size-6 text-brand-text" /><strong>Yes, we come to {area.name}.</strong><Link href="/book" className={buttonVariants({ variant: "link" })}>Book a home visit</Link></p>
          : <p><strong>We do not come to {asked} yet.</strong> You can still visit the lab.</p>)}
      </div>
    </form>
  );
}
