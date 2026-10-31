ALTER TABLE "creatives" ADD COLUMN "mime_type" text;--> statement-breakpoint
ALTER TABLE "creatives" ADD COLUMN "local_path" text;--> statement-breakpoint
ALTER TABLE "predictions" ADD COLUMN "breakdown" jsonb;--> statement-breakpoint
ALTER TABLE "predictions" ADD COLUMN "persona_results" jsonb;--> statement-breakpoint
ALTER TABLE "tests" ADD COLUMN "personas" jsonb;--> statement-breakpoint
ALTER TABLE "tests" ADD COLUMN "error" text;