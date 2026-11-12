"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { and, eq, ne, count } from "drizzle-orm";
import { del } from "@vercel/blob";
import { db, schema } from "@/db";
import { assertAdmin } from "@/lib/auth";
import { startTest } from "@/lib/pipeline";
import { kickWorkers } from "@/lib/queue";
import { isAllowedMediaUrl, rehostRemoteMedia } from "@/lib/remoteMedia";
import { kickJudgeWorkers, queueLibraryJudgements } from "@/lib/judge";

const { libraryAds, users, sessions, tests, adminEvents } = schema;
const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

async function originFromHeaders() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return host ? `${h.get("x-forwarded-proto") ?? "https"}://${host}` : null;
}

/** Queue judge runs for these library ads (or all unjudged ones) and wake a worker. Never throws. */
async function judgeLibrary(ids?: string[]) {
  try {
    const n = await queueLibraryJudgements(ids);
    const origin = n ? await originFromHeaders() : null;
    if (origin) await kickJudgeWorkers(origin, Math.min(3, n));
    return n;
  } catch (e) {
    console.error("[admin] queue judgements failed", e);
    return 0;
  }
}

async function log(adminId: string, action: string, targetType: string, targetId: string, detail?: Record<string, unknown>) {
  await db.insert(adminEvents).values({ adminId, action, targetType, targetId, detail });
}

export type ActionResult = { ok: true } | { ok: false; error: string };
const fail = (error: string): ActionResult => ({ ok: false, error });

/* ---------- Library moderation ---------- */

export async function approveAd(id: string): Promise<ActionResult> {
  const admin = await assertAdmin();
  if (!isUuid(id)) return fail("Unknown ad");
  // Only pending ads can be approved, so two admins clicking at once can't double-handle it
  const [row] = await db.update(libraryAds)
    .set({ status: "approved", rejectReason: null, reviewedBy: admin.user.id, reviewedAt: new Date() })
    .where(and(eq(libraryAds.id, id), ne(libraryAds.status, "approved"))).returning({ id: libraryAds.id });
  if (!row) return fail("Already approved, or it no longer exists.");
  await log(admin.user.id, "library.approve", "library_ad", id);
  await judgeLibrary([id]);
  revalidatePath("/app/admin/library");
  revalidatePath("/app/library");
  return { ok: true };
}

export async function rejectAd(id: string, reason?: string): Promise<ActionResult> {
  const admin = await assertAdmin();
  if (!isUuid(id)) return fail("Unknown ad");
  const why = String(reason ?? "").trim().slice(0, 300);
  if (why.length < 3) return fail("Add a short reason so the submitter knows why.");
  const [row] = await db.update(libraryAds)
    .set({ status: "rejected", rejectReason: why, reviewedBy: admin.user.id, reviewedAt: new Date() })
    .where(eq(libraryAds.id, id)).returning({ id: libraryAds.id });
  if (!row) return fail("That ad no longer exists.");
  await log(admin.user.id, "library.reject", "library_ad", id, { reason: why });
  revalidatePath("/app/admin/library");
  revalidatePath("/app/library");
  return { ok: true };
}

export async function deleteAd(id: string): Promise<ActionResult> {
  const admin = await assertAdmin();
  if (!isUuid(id)) return fail("Unknown ad");
  const [row] = await db.delete(libraryAds).where(eq(libraryAds.id, id)).returning({ mediaUrl: libraryAds.mediaUrl, brand: libraryAds.brand });
  if (!row) return fail("That ad no longer exists.");
  if (row.mediaUrl) await del(row.mediaUrl).catch((e) => console.error("[admin] blob delete failed", e));
  await log(admin.user.id, "library.delete", "library_ad", id, { brand: row.brand });
  revalidatePath("/app/admin/library");
  revalidatePath("/app/library");
  return { ok: true };
}

/* ---------- Users ---------- */

export async function setRole(userId: string, role: "admin" | "member"): Promise<ActionResult> {
  const admin = await assertAdmin();
  if (!isUuid(userId) || !["admin", "member"].includes(role)) return fail("Invalid request");
  if (userId === admin.user.id && role === "member") return fail("You can't remove your own admin access.");
  if (role === "member") {
    const [{ n }] = await db.select({ n: count() }).from(users).where(eq(users.role, "admin"));
    if (n <= 1) return fail("There must be at least one admin.");
  }
  const [row] = await db.update(users).set({ role }).where(eq(users.id, userId)).returning({ id: users.id });
  if (!row) return fail("User not found");
  await log(admin.user.id, `user.role.${role}`, "user", userId);
  revalidatePath("/app/admin/users");
  return { ok: true };
}

export async function setDisabled(userId: string, disabled: boolean): Promise<ActionResult> {
  const admin = await assertAdmin();
  if (!isUuid(userId)) return fail("Invalid request");
  if (userId === admin.user.id) return fail("You can't disable your own account.");
  const [row] = await db.update(users).set({ disabledAt: disabled ? new Date() : null }).where(eq(users.id, userId)).returning({ id: users.id });
  if (!row) return fail("User not found");
  if (disabled) await db.delete(sessions).where(eq(sessions.userId, userId)); // sign them out everywhere
  await log(admin.user.id, disabled ? "user.disable" : "user.enable", "user", userId);
  revalidatePath("/app/admin/users");
  return { ok: true };
}

/* ---------- Tests ---------- */

export async function retryTest(testId: string): Promise<ActionResult> {
  const admin = await assertAdmin();
  if (!isUuid(testId)) return fail("Unknown test");
  try {
    await startTest(testId);
  } catch (e) {
    return fail((e as Error).message);
  }
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (host) await kickWorkers(`${h.get("x-forwarded-proto") ?? "https"}://${host}`, 8);
  await log(admin.user.id, "test.retry", "test", testId);
  revalidatePath("/app/admin/tests");
  revalidatePath("/app/admin");
  return { ok: true };
}

export async function markTestFailed(testId: string): Promise<ActionResult> {
  const admin = await assertAdmin();
  if (!isUuid(testId)) return fail("Unknown test");
  const [row] = await db.update(tests).set({ status: "failed", error: "Stopped by an admin. Run it again to retry." })
    .where(eq(tests.id, testId)).returning({ id: tests.id });
  if (!row) return fail("Test not found");
  await db.delete(schema.jobs).where(eq(schema.jobs.testId, testId));
  await log(admin.user.id, "test.stop", "test", testId);
  revalidatePath("/app/admin/tests");
  revalidatePath("/app/admin");
  return { ok: true };
}

/** Give a library ad its video/image from a Meta media link (e.g. right-click → Copy video address in the Ad Library). */
export async function attachMediaFromUrl(id: string, url?: string): Promise<ActionResult> {
  const admin = await assertAdmin();
  if (!isUuid(id)) return fail("Unknown ad");
  const link = String(url ?? "").trim();
  if (!isAllowedMediaUrl(link)) return fail("Paste a video or image link from the Ad Library (it starts with https://…fbcdn.net).");
  let media;
  try {
    media = await rehostRemoteMedia(link);
  } catch (e) {
    return fail((e as Error).message);
  }
  const [row] = await db.update(libraryAds).set({
    mediaUrl: media.url, mediaType: media.type.startsWith("video/") ? "video" : "image", mimeType: media.type,
  }).where(eq(libraryAds.id, id)).returning({ id: libraryAds.id });
  if (!row) return fail("That ad no longer exists.");
  await log(admin.user.id, "library.attach_media", "library_ad", id);
  await judgeLibrary([id]);
  revalidatePath("/app/admin/library");
  revalidatePath("/app/library");
  return { ok: true };
}

/** Judge every approved library ad that has a video or image but no rating yet. */
export async function judgeAllLibrary(): Promise<ActionResult> {
  const admin = await assertAdmin();
  const n = await judgeLibrary();
  await log(admin.user.id, "library.judge_all", "library_ad", "*", { queued: n });
  revalidatePath("/app/admin/library");
  return n ? { ok: true } : fail("Every library ad with a video or image is already rated.");
}
