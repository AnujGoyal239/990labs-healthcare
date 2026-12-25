import { z } from "zod";

/** Form rules used by both the page and the server, so they always match. */
export const mobileField = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, "").replace(/^\+91/, ""))
  .refine((v) => /^[6-9]\d{9}$/.test(v), "Enter a 10-digit mobile number that starts with 6, 7, 8 or 9");

export const nameField = z.string().trim().min(2, "Enter the patient's full name").max(80, "Use 80 characters or fewer");

export const passwordField = z.string().min(12, "Use 12 characters or more").max(200, "Use 200 characters or fewer");
export const emailField = z.email("Enter an email address, for example name@example.com").max(200).transform((v) => v.toLowerCase());
