CREATE TABLE "admin_session" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"admin_id" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admin_user" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "appointment" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"public_id" text NOT NULL,
	"access_token_hash" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"request_hash" text NOT NULL,
	"treatment_id" text NOT NULL,
	"practitioner_id" text NOT NULL,
	"any_dentist" boolean NOT NULL,
	"urgent" boolean NOT NULL,
	"patient_name" text NOT NULL,
	"patient_mobile" text NOT NULL,
	"returning" boolean NOT NULL,
	"under_18" boolean NOT NULL,
	"guardian_name" text,
	"patient_note" text DEFAULT '' NOT NULL,
	"internal_note" text DEFAULT '' NOT NULL,
	"start" timestamp with time zone NOT NULL,
	"end" timestamp with time zone NOT NULL,
	"status" text NOT NULL,
	"consent_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "appointment_event" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "appointment_event_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"appointment_id" text NOT NULL,
	"event_type" text NOT NULL,
	"old_value" text,
	"new_value" text NOT NULL,
	"admin_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leave" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"practitioner_id" text NOT NULL,
	"start" timestamp with time zone NOT NULL,
	"end" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "practitioner" (
	"site_id" text NOT NULL,
	"id" text NOT NULL,
	"name" text NOT NULL,
	"qualification" text,
	"registration_no" text,
	"languages" text[] NOT NULL,
	"treatment_ids" text[] NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "practitioner_site_id_id_pk" PRIMARY KEY("site_id","id")
);
--> statement-breakpoint
CREATE TABLE "rate_limit" (
	"key" text PRIMARY KEY NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"count" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "schedule" (
	"site_id" text NOT NULL,
	"practitioner_id" text NOT NULL,
	"weekday" integer NOT NULL,
	"start" text NOT NULL,
	"end" text NOT NULL,
	"breaks" jsonb NOT NULL,
	CONSTRAINT "schedule_site_id_practitioner_id_weekday_pk" PRIMARY KEY("site_id","practitioner_id","weekday")
);
--> statement-breakpoint
CREATE TABLE "site" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"config" jsonb NOT NULL,
	"demo" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "treatment" (
	"site_id" text NOT NULL,
	"id" text NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"content" jsonb NOT NULL,
	"price_type" text NOT NULL,
	"starting_price" integer,
	"duration" integer NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "treatment_site_id_id_pk" PRIMARY KEY("site_id","id")
);
--> statement-breakpoint
ALTER TABLE "admin_session" ADD CONSTRAINT "admin_session_site_id_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_session" ADD CONSTRAINT "admin_session_admin_id_admin_user_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admin_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_user" ADD CONSTRAINT "admin_user_site_id_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment" ADD CONSTRAINT "appointment_site_id_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment" ADD CONSTRAINT "appointment_site_id_treatment_id_treatment_site_id_id_fk" FOREIGN KEY ("site_id","treatment_id") REFERENCES "public"."treatment"("site_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment" ADD CONSTRAINT "appointment_site_id_practitioner_id_practitioner_site_id_id_fk" FOREIGN KEY ("site_id","practitioner_id") REFERENCES "public"."practitioner"("site_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment_event" ADD CONSTRAINT "appointment_event_appointment_id_appointment_id_fk" FOREIGN KEY ("appointment_id") REFERENCES "public"."appointment"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment_event" ADD CONSTRAINT "appointment_event_admin_id_admin_user_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admin_user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leave" ADD CONSTRAINT "leave_site_id_practitioner_id_practitioner_site_id_id_fk" FOREIGN KEY ("site_id","practitioner_id") REFERENCES "public"."practitioner"("site_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practitioner" ADD CONSTRAINT "practitioner_site_id_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule" ADD CONSTRAINT "schedule_site_id_practitioner_id_practitioner_site_id_id_fk" FOREIGN KEY ("site_id","practitioner_id") REFERENCES "public"."practitioner"("site_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "treatment" ADD CONSTRAINT "treatment_site_id_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "admin_site_email" ON "admin_user" USING btree ("site_id","email");--> statement-breakpoint
CREATE UNIQUE INDEX "appointment_site_public" ON "appointment" USING btree ("site_id","public_id");--> statement-breakpoint
CREATE UNIQUE INDEX "appointment_site_key" ON "appointment" USING btree ("site_id","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "appointment_token" ON "appointment" USING btree ("access_token_hash");--> statement-breakpoint
CREATE INDEX "appointment_diary" ON "appointment" USING btree ("site_id","practitioner_id","start");--> statement-breakpoint
CREATE INDEX "appointment_site_created" ON "appointment" USING btree ("site_id","created_at");--> statement-breakpoint
CREATE INDEX "appointment_event_appointment" ON "appointment_event" USING btree ("appointment_id");--> statement-breakpoint
CREATE INDEX "leave_practitioner" ON "leave" USING btree ("site_id","practitioner_id");