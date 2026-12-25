import { boolean, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

const at = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const site = pgTable("site", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  config: jsonb("config").notNull(),
  demo: boolean("demo").notNull(),
});

const siteId = () => text("site_id").notNull().references(() => site.id, { onDelete: "cascade" });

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

export const rateLimit = pgTable("rate_limit", {
  key: text("key").primaryKey(),
  windowStart: at("window_start").notNull(),
  count: integer("count").notNull(),
});
