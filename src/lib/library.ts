import "server-only";
import { and, count, desc, eq, gt, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";

export const CATEGORIES = [
  "Beauty & personal care", "Fashion & accessories", "Food & beverage", "Health & wellness",
  "Home & kitchen", "Electronics & gadgets", "Fintech & banking", "Edtech & courses",
  "Apps & SaaS", "Travel & hospitality", "Auto", "Real estate", "Other",
] as const;

/** Limits that keep the queue usable and spam out. */
export const SUBMISSIONS_PER_DAY = 10;
export const MAX_PENDING_PER_USER = 25;

/**
 * Accepts only real Ad Library links (facebook.com/ads/library/?id=123...).
 * Returns the cleaned URL and the ad's id, or null.
 */
export function parseAdLibraryUrl(raw: string): { url: string; id: string } | null {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== "https:") return null;
  if (!/^(www\.|m\.|web\.)?facebook\.com$/.test(u.hostname)) return null;
  if (!u.pathname.replace(/\/+$/, "").endsWith("/ads/library")) return null;
  const id = u.searchParams.get("id") ?? "";
  if (!/^\d{5,25}$/.test(id)) return null;
  return { url: `https://www.facebook.com/ads/library/?id=${id}`, id };
}

const blobUrl = z.string().url().refine((u) => {
  try {
    const x = new URL(u);
    return x.protocol === "https:" && x.hostname.endsWith(".blob.vercel-storage.com") && x.pathname.startsWith("/library/");
  } catch { return false; }
}, "That file didn't upload to Preflight correctly. Try uploading again.");

export const Submission = z.object({
  brand: z.string().trim().min(1, "Add the brand name").max(80, "Brand name is too long"),
  category: z.enum(CATEGORIES, { message: "Pick a category" }),
  why: z.string().trim().min(20, "Tell us why it's good (at least 20 characters)").max(600, "Keep it under 600 characters"),
  adLibraryUrl: z.string().trim().max(500).optional().or(z.literal("")),
  media: z.object({
    url: blobUrl,
    type: z.string().regex(/^(video|image)\//, "Only videos and images"),
  }).nullable().optional(),
  /** A video/image link from Meta's CDN, captured by the Save to Preflight button. Downloaded and stored on submit. */
  remoteMediaUrl: z.string().trim().max(2000).optional().or(z.literal("")),
  startedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  stillActive: z.boolean().optional(),
});

export type SubmissionInput = z.infer<typeof Submission>;

/** Days an ad has been live, from its start date. Null when unknown or nonsensical. */
export function daysRunning(startedOn: string | null, now = new Date()) {
  if (!startedOn) return null;
  const d = Math.floor((now.getTime() - new Date(`${startedOn}T00:00:00Z`).getTime()) / 864e5);
  return d >= 0 && d < 3650 ? d : null;
}

export async function submissionLimits(userId: string) {
  const [[{ today }], [{ pending }]] = await Promise.all([
    db.select({ today: count() }).from(schema.libraryAds)
      .where(and(eq(schema.libraryAds.submittedBy, userId), gt(schema.libraryAds.createdAt, new Date(Date.now() - 864e5)))),
    db.select({ pending: count() }).from(schema.libraryAds)
      .where(and(eq(schema.libraryAds.submittedBy, userId), eq(schema.libraryAds.status, "pending"))),
  ]);
  return { today, pending };
}

/** Is this Ad Library ad already in the library or waiting for review? */
export async function findDuplicate(adLibraryId: string) {
  const [row] = await db.select({ id: schema.libraryAds.id, status: schema.libraryAds.status, mediaUrl: schema.libraryAds.mediaUrl }).from(schema.libraryAds)
    .where(and(eq(schema.libraryAds.adLibraryId, adLibraryId), inArray(schema.libraryAds.status, ["pending", "approved"])))
    .limit(1);
  return row ?? null;
}

export async function listApproved(opts: { category?: string; q?: string; limit?: number } = {}) {
  const rows = await db.select().from(schema.libraryAds)
    .where(and(eq(schema.libraryAds.status, "approved"), opts.category ? eq(schema.libraryAds.category, opts.category) : undefined))
    .orderBy(desc(schema.libraryAds.reviewedAt)).limit(opts.limit ?? 200);
  const q = opts.q?.trim().toLowerCase();
  return q ? rows.filter((r) => r.brand.toLowerCase().includes(q) || r.why.toLowerCase().includes(q)) : rows;
}

export async function listMine(userId: string) {
  return db.select().from(schema.libraryAds).where(eq(schema.libraryAds.submittedBy, userId))
    .orderBy(desc(schema.libraryAds.createdAt)).limit(50);
}
