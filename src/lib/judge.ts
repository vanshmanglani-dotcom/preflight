import "server-only";
import { and, count, desc, eq, gt, inArray, isNotNull, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { judgeAd } from "@/lib/ai/judge";
import { uploadCreative } from "@/lib/ai/files";
import { isAllowedMediaUrl, rehostRemoteMedia } from "@/lib/remoteMedia";

const { judgements, libraryAds } = schema;
export const JUDGEMENTS_PER_HOUR = 30;
const MAX_ATTEMPTS = 3;

/** Strip Meta's expiring signature so the same video counts as the same ad. */
const mediaKey = (url: string) => { try { const u = new URL(url); return `${u.hostname}${u.pathname}`; } catch { return url; } };

/** Start judging an ad seen in the browser. Reuses a recent judgement of the same ad instead of paying twice. */
export async function createExtensionJudgement(input: {
  userId: string; isAdmin: boolean; mediaUrl: string; pageUrl?: string; adLibraryId?: string | null; brand?: string | null;
}) {
  if (!isAllowedMediaUrl(input.mediaUrl)) throw Object.assign(new Error("Preflight can read ads on Meta's Ad Library, Facebook and Instagram."), { status: 400 });

  const since = new Date(Date.now() - 7 * 864e5);
  const mine = await db.select().from(judgements)
    .where(and(eq(judgements.userId, input.userId), gt(judgements.createdAt, since), ne(judgements.status, "failed")))
    .orderBy(desc(judgements.createdAt)).limit(200);
  const key = mediaKey(input.mediaUrl);
  const again = mine.find((j) => (input.adLibraryId && j.adLibraryId === input.adLibraryId) || (j.pageUrl && j.pageUrl === input.mediaUrl) || mediaKey(j.pageUrl ?? "") === key);
  if (again) return { id: again.id, reused: true };

  if (!input.isAdmin) {
    const [{ n }] = await db.select({ n: count() }).from(judgements)
      .where(and(eq(judgements.userId, input.userId), gt(judgements.createdAt, new Date(Date.now() - 3600_000))));
    if (n >= JUDGEMENTS_PER_HOUR) throw Object.assign(new Error(`You've judged ${JUDGEMENTS_PER_HOUR} ads in the last hour. Try again shortly.`), { status: 429 });
  }

  // Meta's links expire within days: keep our own copy before anything else
  const media = await rehostRemoteMedia(input.mediaUrl);
  const [row] = await db.insert(judgements).values({
    userId: input.userId, source: "extension",
    // pageUrl keeps the original media link so the same ad is recognised next time
    pageUrl: input.mediaUrl, adLibraryId: input.adLibraryId ?? null, brand: input.brand ?? null,
    mediaUrl: media.url, mediaType: media.type.startsWith("video/") ? "video" : "image", mimeType: media.type,
  }).returning({ id: judgements.id });
  return { id: row.id, reused: false };
}

/** Queue judgements for library ads that have media but no judgement yet (or only failed ones). */
export async function queueLibraryJudgements(libraryAdIds?: string[]) {
  const ads = await db.select().from(libraryAds)
    .where(and(eq(libraryAds.status, "approved"), isNotNull(libraryAds.mediaUrl), libraryAdIds?.length ? inArray(libraryAds.id, libraryAdIds) : undefined));
  if (!ads.length) return 0;
  const existing = await db.select({ libraryAdId: judgements.libraryAdId }).from(judgements)
    .where(and(inArray(judgements.libraryAdId, ads.map((a) => a.id)), ne(judgements.status, "failed")));
  const have = new Set(existing.map((e) => e.libraryAdId));
  const todo = ads.filter((a) => !have.has(a.id));
  if (!todo.length) return 0;
  await db.insert(judgements).values(todo.map((a) => ({
    libraryAdId: a.id, source: "library", brand: a.brand, adLibraryId: a.adLibraryId,
    mediaUrl: a.mediaUrl!, mediaType: a.mediaType ?? "video", mimeType: a.mimeType ?? (a.mediaType === "image" ? "image/jpeg" : "video/mp4"),
  })));
  return todo.length;
}

/** Claim one judgement. Ones stuck "running" for 6+ minutes are retried. */
async function claim() {
  const res = await db.execute(sql`
    UPDATE judgements SET status = 'running', locked_at = now(), attempts = attempts + 1
    WHERE id = (
      SELECT id FROM judgements
      WHERE (status = 'queued' OR (status = 'running' AND locked_at < now() - interval '6 minutes'))
        AND attempts < ${MAX_ATTEMPTS}
      ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED
    ) RETURNING id`);
  const id = (res as unknown as { rows: { id: string }[] }).rows?.[0]?.id;
  if (!id) return null;
  const [row] = await db.select().from(judgements).where(eq(judgements.id, id));
  return row ?? null;
}

async function processOne(j: typeof judgements.$inferSelect) {
  try {
    const file = await uploadCreative({ url: j.mediaUrl, mimeType: j.mimeType });
    const result = await judgeAd(file, { brand: j.brand });
    await db.update(judgements).set({
      status: "ready", result, overall: result.overall, verdict: result.verdict, error: null, finishedAt: new Date(),
    }).where(eq(judgements.id, j.id));
  } catch (e) {
    const msg = (e as Error).message?.slice(0, 400) || "Judging failed";
    console.error(`[judge] ${j.id} attempt ${j.attempts}`, e);
    const last = j.attempts >= MAX_ATTEMPTS;
    await db.update(judgements).set({ status: last ? "failed" : "queued", error: msg, ...(last ? { finishedAt: new Date() } : {}) })
      .where(eq(judgements.id, j.id));
  }
}

/** Work through the queue until it's empty or the time budget runs out. Returns true if work remains. */
export async function runJudgeWorker(budgetMs: number) {
  const deadline = Date.now() + budgetMs;
  while (Date.now() < deadline - 90_000) { // leave room for one judgement to finish
    const j = await claim();
    if (!j) return false;
    await processOne(j);
  }
  const [{ n }] = await db.select({ n: count() }).from(judgements).where(eq(judgements.status, "queued"));
  return n > 0;
}

export async function kickJudgeWorkers(origin: string, n = 1) {
  await Promise.all(Array.from({ length: n }, () =>
    fetch(`${origin}/api/judge/work`, { method: "POST", cache: "no-store" }).catch(() => null)));
}

/** Who may see a judgement: its owner, admins, or anyone signed in for library ads. */
export async function loadJudgementFor(id: string, viewer: { user: { id: string }; isAdmin: boolean }) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [j] = await db.select().from(judgements).where(eq(judgements.id, id));
  if (!j) return null;
  if (j.userId === viewer.user.id || viewer.isAdmin || j.libraryAdId) return j;
  return null;
}

/** Latest finished judgement per library ad, for the board. */
export async function judgementsForLibrary(ids: string[]) {
  if (!ids.length) return new Map<string, { id: string; overall: number | null; verdict: string | null }>();
  const rows = await db.select({ id: judgements.id, libraryAdId: judgements.libraryAdId, overall: judgements.overall, verdict: judgements.verdict, at: judgements.finishedAt })
    .from(judgements).where(and(inArray(judgements.libraryAdId, ids), eq(judgements.status, "ready"))).orderBy(desc(judgements.finishedAt));
  const m = new Map<string, { id: string; overall: number | null; verdict: string | null }>();
  for (const r of rows) if (r.libraryAdId && !m.has(r.libraryAdId)) m.set(r.libraryAdId, { id: r.id, overall: r.overall, verdict: r.verdict });
  return m;
}
