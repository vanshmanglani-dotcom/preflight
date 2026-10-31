CREATE TABLE "jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"test_id" uuid NOT NULL,
	"creative_id" uuid,
	"kind" text NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" text DEFAULT 'queued' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"run_after" timestamp with time zone DEFAULT now() NOT NULL,
	"locked_at" timestamp with time zone,
	"last_error" text,
	"result" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "login_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "panels" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"audience_key" text NOT NULL,
	"audience_text" text NOT NULL,
	"personas" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "creatives" ADD COLUMN "gemini_file_name" text;--> statement-breakpoint
ALTER TABLE "creatives" ADD COLUMN "gemini_file_uri" text;--> statement-breakpoint
ALTER TABLE "creatives" ADD COLUMN "gemini_uploaded_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "predictions" ADD COLUMN "score_lo" real;--> statement-breakpoint
ALTER TABLE "predictions" ADD COLUMN "score_hi" real;--> statement-breakpoint
ALTER TABLE "predictions" ADD COLUMN "tie_group" integer;--> statement-breakpoint
ALTER TABLE "predictions" ADD COLUMN "viewer_score" real;--> statement-breakpoint
ALTER TABLE "predictions" ADD COLUMN "rubric_score" real;--> statement-breakpoint
ALTER TABLE "predictions" ADD COLUMN "rubric" jsonb;--> statement-breakpoint
ALTER TABLE "predictions" ADD COLUMN "facts" jsonb;--> statement-breakpoint
ALTER TABLE "predictions" ADD COLUMN "rates" jsonb;--> statement-breakpoint
ALTER TABLE "predictions" ADD COLUMN "runs" integer;--> statement-breakpoint
ALTER TABLE "tests" ADD COLUMN "panel_id" uuid;--> statement-breakpoint
ALTER TABLE "tests" ADD COLUMN "method_version" text;--> statement-breakpoint
ALTER TABLE "tests" ADD COLUMN "finalized_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_test_id_tests_id_fk" FOREIGN KEY ("test_id") REFERENCES "public"."tests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_creative_id_creatives_id_fk" FOREIGN KEY ("creative_id") REFERENCES "public"."creatives"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "panels" ADD CONSTRAINT "panels_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "jobs_claim" ON "jobs" USING btree ("status","run_after");--> statement-breakpoint
CREATE INDEX "jobs_test" ON "jobs" USING btree ("test_id");--> statement-breakpoint
CREATE INDEX "login_attempts_email" ON "login_attempts" USING btree ("email","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "panels_ws_audience" ON "panels" USING btree ("workspace_id","audience_key");