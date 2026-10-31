import {
  pgTable, uuid, text, timestamp, integer, real, jsonb, pgEnum,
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
  stopsScrolling: boolean;
  watchedUntilSec: number; // seconds watched; 0 = scrolled past
  clickProbability: number; // 0-1
  purchaseProbability: number; // 0-1
  reaction: string;
  dropOffReason: string | null;
};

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
  passwordHash: text("password_hash").notNull(),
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
