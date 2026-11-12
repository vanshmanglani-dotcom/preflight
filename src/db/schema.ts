import {
  pgTable, uuid, text, timestamp, integer, real, jsonb, pgEnum, uniqueIndex, index, boolean, date,
} from "drizzle-orm/pg-core";

export type Persona = {
  id: string;
  name: string;
  age: number;
  city: string;
  language: string;
  description: string;
  scrollHabits: string;
};

export type CreativeBreakdown = {
  summary: string;
  hook: string;
  productFirstSeenSec: number | null;
  language: string;
  onScreenText: string;
  pacing: string;
  durationSec: number;
};

export type PersonaResult = {
  personaId: string;
  run?: number;
  stopsScrolling: boolean;
  watchedUntilSec: number; // seconds watched; 0 = scrolled past
  clickProbability: number; // 0-1
  purchaseProbability: number; // 0-1
  reaction: string;
  dropOffReason: string | null;
};

/** Checkable facts the AI extracts from a creative; the rubric scores these with plain code. */
export type Facts = {
  durationSec: number;
  hookSec: number | null; // first attention-grabbing moment
  productFirstSec: number | null;
  brandFirstSec: number | null;
  brandRepeated: boolean;
  claimClarity: "none" | "buried" | "clear";
  claimSec: number | null;
  mainClaim: string | null;
  offer: "none" | "vague" | "specific";
  offerText: string | null;
  cta: "none" | "end_only" | "clear";
  captions: "none" | "partial" | "full";
  cutsPer10s: number;
  deadAirSec: number;
  spokenLanguage: string;
  languageFit: "mismatch" | "partial" | "match";
  socialProof: "none" | "generic" | "specific";
  aspectRatio: "9:16" | "4:5" | "1:1" | "16:9" | "other";
  textUnderUi: boolean;
  nativeFeel: "ad" | "mixed" | "native";
  summary: string;
  hookDescription: string;
  strengths: string[];
  issues: { atSec: number | null; text: string; fix: string }[];
};

export type Range = { mid: number; lo: number; hi: number };
export type RubricRow = { id: string; label: string; score: number; evidence: string; weight: number };
export type Rates = { hook: Range; ctr: Range; purchase: Range };

export const testGoal = pgEnum("test_goal", ["thumbstop", "clicks", "purchases"]);
export const testStatus = pgEnum("test_status", ["draft", "processing", "ready", "failed"]);
export const mediaType = pgEnum("media_type", ["video", "image"]);

export const workspaces = pgTable("workspaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash"), // null for Google-only accounts
  googleSub: text("google_sub").unique(),
  role: text("role").default("member").notNull(), // member | admin
  disabledAt: timestamp("disabled_at", { withTimezone: true }),
  workspaceId: uuid("workspace_id").references(() => workspaces.id, { onDelete: "cascade" }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// id = sha256 of the random token stored in the user's cookie
export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const brands = pgTable("brands", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  category: text("category"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// One upload of 2-30 creatives that get ranked against each other
export const tests = pgTable("tests", {
  id: uuid("id").primaryKey().defaultRandom(),
  brandId: uuid("brand_id").references(() => brands.id, { onDelete: "cascade" }).notNull(),
  name: text("name").notNull(),
  goal: testGoal("goal").default("thumbstop").notNull(),
  audience: jsonb("audience").$type<{ preset?: string; description?: string }>(),
  status: testStatus("status").default("draft").notNull(),
  personas: jsonb("personas").$type<Persona[]>(),
  panelId: uuid("panel_id"),
  methodVersion: text("method_version"),
  finalizedAt: timestamp("finalized_at", { withTimezone: true }),
  error: text("error"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const creatives = pgTable("creatives", {
  id: uuid("id").primaryKey().defaultRandom(),
  testId: uuid("test_id").references(() => tests.id, { onDelete: "cascade" }).notNull(),
  label: text("label").notNull(),
  fileUrl: text("file_url").notNull(),
  mediaType: mediaType("media_type").notNull(),
  mimeType: text("mime_type"),
  localPath: text("local_path"),
  geminiFileName: text("gemini_file_name"),
  geminiFileUri: text("gemini_file_uri"),
  geminiUploadedAt: timestamp("gemini_uploaded_at", { withTimezone: true }),
  durationSec: real("duration_sec"),
  language: text("language"),
  metaAdId: text("meta_ad_id"), // links to real results later
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// What the model predicted, before spend
export const predictions = pgTable("predictions", {
  id: uuid("id").primaryKey().defaultRandom(),
  creativeId: uuid("creative_id").references(() => creatives.id, { onDelete: "cascade" }).notNull(),
  score: real("score").notNull(),           // 0-100
  confidence: real("confidence").notNull(), // 0-1
  rank: integer("rank"),
  hookScore: real("hook_score"),
  attentionCurve: jsonb("attention_curve").$type<{ t: number; retention: number }[]>(),
  reasons: jsonb("reasons").$type<{ type: "strength" | "issue"; text: string; atSec?: number; fix?: string }[]>(),
  breakdown: jsonb("breakdown").$type<CreativeBreakdown>(),
  scoreLo: real("score_lo"),
  scoreHi: real("score_hi"),
  tieGroup: integer("tie_group"),
  viewerScore: real("viewer_score"),
  rubricScore: real("rubric_score"),
  rubric: jsonb("rubric").$type<RubricRow[]>(),
  facts: jsonb("facts").$type<Facts>(),
  rates: jsonb("rates").$type<Rates>(),
  runs: integer("runs"),
  personaResults: jsonb("persona_results").$type<PersonaResult[]>(),
  modelVersion: text("model_version").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// What actually happened, after spend: this is the calibration loop
export const outcomes = pgTable("outcomes", {
  id: uuid("id").primaryKey().defaultRandom(),
  creativeId: uuid("creative_id").references(() => creatives.id, { onDelete: "cascade" }).notNull(),
  source: text("source").default("manual").notNull(), // manual | meta
  spend: real("spend"),
  impressions: integer("impressions"),
  ctr: real("ctr"),
  hookRate: real("hook_rate"),
  roas: real("roas"),
  capturedAt: timestamp("captured_at", { withTimezone: true }).defaultNow().notNull(),
});

/** A saved viewer panel: the same people judge every test for the same audience. */
export const panels = pgTable("panels", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id").references(() => workspaces.id, { onDelete: "cascade" }).notNull(),
  audienceKey: text("audience_key").notNull(),
  audienceText: text("audience_text").notNull(),
  personas: jsonb("personas").$type<Persona[]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("panels_ws_audience").on(t.workspaceId, t.audienceKey)]);

/** Postgres-backed job queue. Each AI call is its own small job that can retry. */
export const jobs = pgTable("jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  testId: uuid("test_id").references(() => tests.id, { onDelete: "cascade" }).notNull(),
  creativeId: uuid("creative_id").references(() => creatives.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(), // panel | prepare | facts | viewer
  payload: jsonb("payload").$type<Record<string, unknown>>().default({}).notNull(),
  status: text("status").default("queued").notNull(), // queued | running | done | failed
  attempts: integer("attempts").default(0).notNull(),
  runAfter: timestamp("run_after", { withTimezone: true }).defaultNow().notNull(),
  lockedAt: timestamp("locked_at", { withTimezone: true }),
  lastError: text("last_error"),
  result: jsonb("result"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("jobs_claim").on(t.status, t.runAfter), index("jobs_test").on(t.testId)]);

export const loginAttempts = pgTable("login_attempts", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("login_attempts_email").on(t.email, t.createdAt)]);

/**
 * Community library: ads people think are good. Nothing shows on the board until an admin approves it.
 * status: pending | approved | rejected
 */
export const libraryAds = pgTable("library_ads", {
  id: uuid("id").primaryKey().defaultRandom(),
  submittedBy: uuid("submitted_by").references(() => users.id, { onDelete: "set null" }),
  brand: text("brand").notNull(),
  category: text("category").notNull(),
  why: text("why").notNull(),
  adLibraryUrl: text("ad_library_url"),
  adLibraryId: text("ad_library_id"),
  mediaUrl: text("media_url"),
  mediaType: text("media_type"), // video | image
  mimeType: text("mime_type"),
  startedOn: date("started_on"),
  stillActive: boolean("still_active"),
  status: text("status").default("pending").notNull(),
  rejectReason: text("reject_reason"),
  reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("library_status").on(t.status, t.createdAt),
  index("library_submitter").on(t.submittedBy, t.createdAt),
  index("library_adlib").on(t.adLibraryId),
]);

/** The judge's emotion-first read of one ad. */
export type Judgement = {
  firstImpression: { innerVoice: string; stopsScrolling: boolean; atSecond: number };
  emotions: { emotion: string; intensity: number; atSec: number | null; trigger: string }[];
  feltOverall: string;
  scores: { hook: number; clarity: number; emotionalPull: number; desire: number; trust: number; brandRecall: number; callToAction: number };
  overall: number;
  verdict: "Scale it" | "Worth testing" | "Needs work" | "Kill it";
  oneLiner: string;
  strengths: string[];
  fixes: { atSec: number | null; problem: string; fix: string }[];
  bestFor: string;
  durationSec: number;
};

/**
 * One judged ad, from the Chrome extension or the community library.
 * status: queued | running | ready | failed
 */
export const judgements = pgTable("judgements", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  libraryAdId: uuid("library_ad_id").references(() => libraryAds.id, { onDelete: "cascade" }),
  source: text("source").notNull(), // extension | library
  pageUrl: text("page_url"),
  adLibraryId: text("ad_library_id"),
  brand: text("brand"),
  mediaUrl: text("media_url").notNull(),
  mediaType: text("media_type").notNull(), // video | image
  mimeType: text("mime_type").notNull(),
  status: text("status").default("queued").notNull(),
  attempts: integer("attempts").default(0).notNull(),
  lockedAt: timestamp("locked_at", { withTimezone: true }),
  error: text("error"),
  overall: integer("overall"),
  verdict: text("verdict"),
  result: jsonb("result").$type<Judgement>(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
}, (t) => [
  index("judgements_claim").on(t.status, t.createdAt),
  index("judgements_user").on(t.userId, t.createdAt),
  index("judgements_library").on(t.libraryAdId, t.status),
]);

/** What admins did, for accountability. */
export const adminEvents = pgTable("admin_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  adminId: uuid("admin_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id"),
  detail: jsonb("detail").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("admin_events_time").on(t.createdAt)]);
