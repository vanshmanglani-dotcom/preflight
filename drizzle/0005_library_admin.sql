ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "role" text DEFAULT 'member' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "disabled_at" timestamp with time zone;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "library_ads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submitted_by" uuid REFERENCES "users"("id") ON DELETE set null,
	"brand" text NOT NULL,
	"category" text NOT NULL,
	"why" text NOT NULL,
	"ad_library_url" text,
	"ad_library_id" text,
	"media_url" text,
	"media_type" text,
	"mime_type" text,
	"started_on" date,
	"still_active" boolean,
	"status" text DEFAULT 'pending' NOT NULL,
	"reject_reason" text,
	"reviewed_by" uuid REFERENCES "users"("id") ON DELETE set null,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "library_status" ON "library_ads" ("status","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "library_submitter" ON "library_ads" ("submitted_by","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "library_adlib" ON "library_ads" ("ad_library_id");--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "admin_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"admin_id" uuid REFERENCES "users"("id") ON DELETE set null,
	"action" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" text,
	"detail" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "admin_events_time" ON "admin_events" ("created_at");
