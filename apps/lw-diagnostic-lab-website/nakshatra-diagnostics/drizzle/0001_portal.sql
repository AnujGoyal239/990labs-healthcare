ALTER TABLE "slot" ADD COLUMN "closed" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "status_event" ADD COLUMN "note" text;