import { boolean, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

const at = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const siteId = () => text("site_id").notNull().references(() => site.id, { onDelete: "cascade" });

export type Mode = "home" | "lab";
export type Status = "new" | "confirmed" | "collected" | "ready" | "cancelled";

export const site = pgTable("site", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  config: jsonb("config").notNull(),
  demo: boolean("demo").notNull(),
});

/** Copied from the brand's config file. Money is whole paise. */
export const test = pgTable("test", {
  siteId: siteId(),
  id: text("id").notNull(),
  name: text("name").notNull(),
  aliases: text("aliases").array().notNull(),
  category: text("category").notNull(),
  price: integer("price").notNull(),
  sample: text("sample").notNull(),
  tube: text("tube").notNull(),
  preparation: text("preparation").notNull(),
  reportTime: text("report_time").notNull(),
  homeAllowed: boolean("home_allowed").notNull(),
}, (t) => [primaryKey({ columns: [t.siteId, t.id] })]);

export const testPackage = pgTable("package", {
  siteId: siteId(),
  id: text("id").notNull(),
  name: text("name").notNull(),
  testIds: text("test_ids").array().notNull(),
  price: integer("price").notNull(),
}, (t) => [primaryKey({ columns: [t.siteId, t.id] })]);

export const slot = pgTable("slot", {
  id: text("id").primaryKey(),
  siteId: siteId(),
  mode: text("mode").$type<Mode>().notNull(),
  start: at("start").notNull(),
  end: at("end").notNull(),
  capacity: integer("capacity").notNull(),
  /** Staff can stop new bookings for one time, for example on a holiday. */
  closed: boolean("closed").notNull().default(false),
}, (t) => [uniqueIndex("slot_site_mode_start").on(t.siteId, t.mode, t.start)]);

export const adminUser = pgTable("admin_user", {
  id: text("id").primaryKey(),
  siteId: siteId(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(),
}, (t) => [uniqueIndex("admin_site_email").on(t.siteId, t.email)]);

export const adminSession = pgTable("admin_session", {
  tokenHash: text("token_hash").primaryKey(),
  siteId: siteId(),
  adminId: text("admin_id").notNull().references(() => adminUser.id, { onDelete: "cascade" }),
  expiresAt: at("expires_at").notNull(),
});

export const booking = pgTable("booking", {
  id: text("id").primaryKey(),
  siteId: siteId(),
  publicId: text("public_id").notNull(),
  accessTokenHash: text("access_token_hash").notNull(),
  idempotencyKey: text("idempotency_key").notNull(),
  /** Detects a repeated key that arrives with different details. */
  requestHash: text("request_hash").notNull(),
  patientName: text("patient_name").notNull(),
  patientAge: integer("patient_age").notNull(),
  patientMobile: text("patient_mobile").notNull(),
  mode: text("mode").$type<Mode>().notNull(),
  address: text("address"),
  pin: text("pin"),
  slotId: text("slot_id").notNull().references(() => slot.id),
  collectionFee: integer("collection_fee").notNull(),
  total: integer("total").notNull(),
  status: text("status").$type<Status>().notNull(),
  internalNote: text("internal_note").notNull().default(""),
  consentAt: at("consent_at").notNull(),
  createdAt: at("created_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("booking_site_public").on(t.siteId, t.publicId),
  uniqueIndex("booking_site_key").on(t.siteId, t.idempotencyKey),
  uniqueIndex("booking_token").on(t.accessTokenHash),
  index("booking_slot").on(t.slotId),
  index("booking_site_created").on(t.siteId, t.createdAt),
]);

export const bookingItem = pgTable("booking_item", {
  bookingId: text("booking_id").notNull().references(() => booking.id, { onDelete: "cascade" }),
  itemType: text("item_type").$type<"test" | "package">().notNull(),
  itemId: text("item_id").notNull(),
  name: text("name").notNull(),
  price: integer("price").notNull(),
}, (t) => [primaryKey({ columns: [t.bookingId, t.itemType, t.itemId] })]);

export const statusEvent = pgTable("status_event", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  bookingId: text("booking_id").notNull().references(() => booking.id, { onDelete: "cascade" }),
  oldStatus: text("old_status").$type<Status>(),
  newStatus: text("new_status").$type<Status>().notNull(),
  /** Empty when the patient created the booking. */
  adminId: text("admin_id").references(() => adminUser.id, { onDelete: "set null" }),
  /** Set when something other than the status changed, such as a new time. */
  note: text("note"),
  createdAt: at("created_at").notNull().defaultNow(),
}, (t) => [index("status_event_booking").on(t.bookingId)]);

export const rateLimit = pgTable("rate_limit", {
  key: text("key").primaryKey(),
  windowStart: at("window_start").notNull(),
  count: integer("count").notNull(),
});
