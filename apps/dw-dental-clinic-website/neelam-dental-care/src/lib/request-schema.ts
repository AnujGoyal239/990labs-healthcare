import { mobileField, nameField } from "@990labs/core/lib/fields";
import { z } from "zod";
import { treatmentIds, type TreatmentId } from "../../sites/treatments.ts";

const details = {
  name: nameField,
  mobile: mobileField,
  visit: z.enum(["new", "returning"], "Choose new or returning"),
  age: z.enum(["adult", "under18"], "Tell us if the patient is under 18"),
  guardian: z.string().trim().max(80, "Use 80 characters or fewer"),
  note: z.string().trim().max(300, "Use 300 characters or fewer"),
};
const guardianRule = (v: { age: string; guardian: string }) => v.age !== "under18" || v.guardian.length >= 2;
const guardianError = { path: ["guardian"], message: "Enter the parent or guardian's full name" };

export const detailsSchema = z.object(details).refine(guardianRule, guardianError);

export const ANY = "any";
export const requestSchema = z.object({
  key: z.uuid(),
  treatment: z.enum(treatmentIds as [TreatmentId, ...TreatmentId[]], "Choose a reason for the visit"),
  urgent: z.boolean(),
  /** A dentist's id, or "any". */
  dentist: z.string().min(1, "Choose a dentist").max(40),
  start: z.iso.datetime("Choose a time"),
  ...details,
  consent: z.literal(true, "Tick the box so the clinic can use these details"),
}).refine(guardianRule, guardianError);
export type AppointmentInput = z.input<typeof requestSchema>;
export type AppointmentRequest = z.output<typeof requestSchema>;
