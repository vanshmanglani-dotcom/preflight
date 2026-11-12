CREATE TABLE IF NOT EXISTS "judgements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid REFERENCES "users"("id") ON DELETE set null,
	"library_ad_id" uuid REFERENCES "library_ads"("id") ON DELETE cascade,
	"source" text NOT NULL,
	"page_url" text,
	"ad_library_id" text,
	"brand" text,
	"media_url" text NOT NULL,
	"media_type" text NOT NULL,
	"mime_type" text NOT NULL,
	"status" text DEFAULT 'queued' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"locked_at" timestamp with time zone,
	"error" text,
	"overall" integer,
	"verdict" text,
	"result" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "judgements_claim" ON "judgements" ("status","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "judgements_user" ON "judgements" ("user_id","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "judgements_library" ON "judgements" ("library_ad_id","status");
