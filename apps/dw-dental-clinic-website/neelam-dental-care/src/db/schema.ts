import { boolean, foreignKey, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { adminUser, site } from "@990labs/core/db/auth-schema";

export { adminSession, adminUser, rateLimit, site } from "@990labs/core/db/auth-schema";

const at = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const siteId = () => text("site_id").notNull().references(() => site.id, { onDelete: "cascade" });

export type Status = "requested" | "confirmed" | "completed" | "cancelled" | "no_show";

/** Copied from the settings file. Money is whole paise. Removed ones stay, marked inactive, for old appointments. */
export const treatment = pgTable("treatment", {
  siteId: siteId(),
  id: text("id").notNull(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  content: jsonb("content").notNull(),
  priceType: text("price_type").$type<"from" | "consult" | "none">().notNull(),
  startingPrice: integer("starting_price"),
  duration: integer("duration").notNull(),
  active: boolean("active").notNull().default(true),
}, (t) => [primaryKey({ columns: [t.siteId, t.id] })]);

export const practitioner = pgTable("practitioner", {
  siteId: siteId(),
  id: text("id").notNull(),
  name: text("name").notNull(),
  qualification: text("qualification"),
  registrationNo: text("registration_no"),
  languages: text("languages").array().notNull(),
  treatmentIds: text("treatment_ids").array().notNull(),
  active: boolean("active").notNull().default(true),
}, (t) => [primaryKey({ columns: [t.siteId, t.id] })]);

export const schedule = pgTable("schedule", {
  siteId: text("site_id").notNull(),
  practitionerId: text("practitioner_id").notNull(),
  weekday: integer("weekday").notNull(),
  start: text("start").notNull(),
  end: text("end").notNull(),
  breaks: jsonb("breaks").$type<{ start: string; end: string }[]>().notNull(),
}, (t) => [
  primaryKey({ columns: [t.siteId, t.practitionerId, t.weekday] }),
  foreignKey({ columns: [t.siteId, t.practitionerId], foreignColumns: [practitioner.siteId, practitioner.id] }).onDelete("cascade"),
]);

export const leave = pgTable("leave", {
  id: text("id").primaryKey(),
  siteId: text("site_id").notNull(),
  practitionerId: text("practitioner_id").notNull(),
  start: at("start").notNull(),
  end: at("end").notNull(),
}, (t) => [
  index("leave_practitioner").on(t.siteId, t.practitionerId),
  foreignKey({ columns: [t.siteId, t.practitionerId], foreignColumns: [practitioner.siteId, practitioner.id] }).onDelete("cascade"),
]);

export const appointment = pgTable("appointment", {
  id: text("id").primaryKey(),
  siteId: siteId(),
  publicId: text("public_id").notNull(),
  accessTokenHash: text("access_token_hash").notNull(),
  idempotencyKey: text("idempotency_key").notNull(),
  /** Detects a repeated key that arrives with different details. */
  requestHash: text("request_hash").notNull(),
  treatmentId: text("treatment_id").notNull(),
  practitionerId: text("practitioner_id").notNull(),
  /** The patient chose "Any available". */
  anyDentist: boolean("any_dentist").notNull(),
  urgent: boolean("urgent").notNull(),
  patientName: text("patient_name").notNull(),
  patientMobile: text("patient_mobile").notNull(),
  returning: boolean("returning").notNull(),
  under18: boolean("under_18").notNull(),
  guardianName: text("guardian_name"),
  patientNote: text("patient_note").notNull().default(""),
  internalNote: text("internal_note").notNull().default(""),
  start: at("start").notNull(),
  end: at("end").notNull(),
  status: text("status").$type<Status>().notNull(),
  consentAt: at("consent_at").notNull(),
  createdAt: at("created_at").notNull().defaultNow(),
}, (t) => [
  foreignKey({ columns: [t.siteId, t.treatmentId], foreignColumns: [treatment.siteId, treatment.id] }),
  foreignKey({ columns: [t.siteId, t.practitionerId], foreignColumns: [practitioner.siteId, practitioner.id] }),
  uniqueIndex("appointment_site_public").on(t.siteId, t.publicId),
  uniqueIndex("appointment_site_key").on(t.siteId, t.idempotencyKey),
  uniqueIndex("appointment_token").on(t.accessTokenHash),
  index("appointment_diary").on(t.siteId, t.practitionerId, t.start),
  index("appointment_site_created").on(t.siteId, t.createdAt),
]);

export const appointmentEvent = pgTable("appointment_event", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  appointmentId: text("appointment_id").notNull().references(() => appointment.id, { onDelete: "cascade" }),
  eventType: text("event_type").$type<"created" | "status" | "moved">().notNull(),
  oldValue: text("old_value"),
  newValue: text("new_value").notNull(),
  /** Empty when the patient sent the request online. */
  adminId: text("admin_id").references(() => adminUser.id, { onDelete: "set null" }),
  createdAt: at("created_at").notNull().defaultNow(),
}, (t) => [index("appointment_event_appointment").on(t.appointmentId)]);
