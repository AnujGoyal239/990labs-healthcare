import { z } from "zod";

/** Used by both the form and the server, so the rules always match. */

export const mobileField = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, "").replace(/^\+91/, ""))
  .refine((v) => /^[6-9]\d{9}$/.test(v), "Enter a 10-digit mobile number that starts with 6, 7, 8 or 9");

export const pinField = z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a 6-digit PIN code");

export const nameField = z.string().trim().min(2, "Enter the patient's full name").max(80, "Use 80 characters or fewer");

export const ageField = z
  .string()
  .trim()
  .regex(/^\d{1,3}$/, "Enter the age in years, for example 42")
  .refine((v) => Number(v) <= 120, "Enter an age from 0 to 120");

export const addressField = z
  .string()
  .trim()
  .min(10, "Enter the house number, street and area")
  .max(300, "Use 300 characters or fewer");

export const detailsSchema = (mode: "home" | "lab") =>
  z.object({
    name: nameField,
    age: ageField,
    mobile: mobileField,
    address: mode === "home" ? addressField : z.string(),
  });

export const itemSchema = z.object({ type: z.enum(["test", "package"]), id: z.string().min(1).max(40) });
export type CartItem = z.infer<typeof itemSchema>;

const common = {
  key: z.uuid(),
  items: z.array(itemSchema).min(1, "Choose at least one test").max(24),
  slotId: z.string().min(1).max(120),
  name: nameField,
  age: ageField,
  mobile: mobileField,
  consent: z.literal(true, "Tick the box so the lab can use these details"),
};

export const bookingSchema = z.discriminatedUnion("mode", [
  z.object({ ...common, mode: z.literal("home"), pin: pinField, address: addressField }),
  z.object({ ...common, mode: z.literal("lab") }),
]);
export type BookingInput = z.input<typeof bookingSchema>;
export type BookingRequest = z.output<typeof bookingSchema>;
