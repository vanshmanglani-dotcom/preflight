import "server-only";
import { createHash } from "node:crypto";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Facts, Persona, PersonaResult } from "@/db/schema";
import { generatePersonas } from "@/lib/ai/personas";
import { extractFacts } from "@/lib/ai/facts";
import { simulateViewers } from "@/lib/ai/viewer";
import { isFresh, uploadCreative, type GeminiFile } from "@/lib/ai/files";
import { GEMINI_MODEL } from "@/lib/ai/gemini";
import { resolveAudience } from "@/lib/audiences";
import { retentionCurve, type Goal } from "@/lib/scoring";
import { scoreRubric } from "@/lib/rubric";
import { mergeFacts, rankWithTies, summarize } from "@/lib/aggregate";
import { BLEND_VIEWERS, FACT_PASSES, METHOD_VERSION, PANEL_SIZE, RUBRIC_VERSION, RUNS, VIEWERS_PER_CALL } from "@/lib/method";
import { completeJob, deleteJobsForTest, enqueue, failJob, testProgress, type Job } from "@/lib/queue";

const { tests, creatives, predictions, brands, panels, jobs } = schema;

const audienceKey = (text: string) => createHash("sha1").update(text.trim().toLowerCase().replace(/\s+/g, " ")).digest("hex");

async function loadTest(testId: string) {
  const [row] = await db.select({ test: tests, brand: brands }).from(tests)
    .innerJoin(brands, eq(brands.id, tests.brandId)).where(eq(tests.id, testId));
  if (!row) throw new Error("Test not found");
  return row;
}

/** Kick off a (re)run: reuse the audience's saved panel if there is one, then queue the work. */
export async function startTest(testId: string) {
  const { test, brand } = await loadTest(testId);
  const items = await db.select().from(creatives).where(eq(creatives.testId, testId));
  if (!items.length) throw new Error("This test has no creatives");

  await deleteJobsForTest(testId);
  await db.delete(predictions).where(inArray(predictions.creativeId, items.map((c) => c.id)));

  const audience = resolveAudience(test.audience);
  const [panel] = brand.workspaceId
    ? await db.select().from(panels).where(and(eq(panels.workspaceId, brand.workspaceId), eq(panels.audienceKey, audienceKey(audience))))
    : [];

  await db.update(tests).set({
    status: "processing", error: null, finalizedAt: null, methodVersion: METHOD_VERSION,
    ...(panel ? { panelId: panel.id, personas: panel.personas.slice(0, PANEL_SIZE) } : {}),
  }).where(eq(tests.id, testId));

  if (panel && panel.personas.length >= PANEL_SIZE) {
    await enqueue(items.map((c) => ({ testId, creativeId: c.id, kind: "prepare" })));
  } else {
    await enqueue([{ testId, kind: "panel", payload: { audience } }]);
  }
}

async function geminiFileFor(c: typeof creatives.$inferSelect): Promise<GeminiFile> {
  if (c.geminiFileUri && c.geminiFileName && isFresh(c.geminiUploadedAt)) {
    return { name: c.geminiFileName, uri: c.geminiFileUri, mimeType: c.mimeType ?? "video/mp4" };
  }
  const f = await uploadCreative({ localPath: c.localPath, url: c.fileUrl, mimeType: c.mimeType ?? (c.mediaType === "video" ? "video/mp4" : "image/jpeg") });
  await db.update(creatives).set({ geminiFileName: f.name, geminiFileUri: f.uri, geminiUploadedAt: new Date() }).where(eq(creatives.id, c.id));
  return f;
}

/** Do one job. Each kind is one small step that finishes well inside a function's time limit. */
async function handle(job: Job): Promise<unknown> {
  const { test, brand } = await loadTest(job.testId);
  const goal = test.goal as Goal;

  if (job.kind === "panel") {
    const audience = String(job.payload.audience ?? resolveAudience(test.audience));
    const key = audienceKey(audience);
    const personas = await generatePersonas(audience, PANEL_SIZE);
    let panelRow: typeof panels.$inferSelect | undefined;
    if (brand.workspaceId) {
      [panelRow] = await db.insert(panels).values({ workspaceId: brand.workspaceId, audienceKey: key, audienceText: audience, personas })
        .onConflictDoUpdate({ target: [panels.workspaceId, panels.audienceKey], set: { personas, audienceText: audience } })
        .returning();
    }
    await db.update(tests).set({ personas, panelId: panelRow?.id ?? null }).where(eq(tests.id, test.id));
    const items = await db.select({ id: creatives.id }).from(creatives).where(eq(creatives.testId, test.id));
    await enqueue(items.map((c) => ({ testId: test.id, creativeId: c.id, kind: "prepare" })));
    return { personas: personas.length };
  }

  const [c] = await db.select().from(creatives).where(eq(creatives.id, job.creativeId!));
  if (!c) throw new Error("Creative not found");

  if (job.kind === "prepare") {
    await geminiFileFor(c);
    await enqueue([{ testId: test.id, creativeId: c.id, kind: "facts", payload: { pass: 0 } }]);
    return { ok: true };
  }

  const file = await geminiFileFor(c);
  const audience = resolveAudience(test.audience);

  if (job.kind === "facts") {
    const facts = await extractFacts(file, { audience, brand: brand.name });
    if (Number(job.payload.pass) === 0) {
      const duration = c.mediaType === "video" ? facts.durationSec : 0;
      const personas = (test.personas ?? []).slice(0, PANEL_SIZE);
      const groups: string[][] = [];
      for (let i = 0; i < personas.length; i += VIEWERS_PER_CALL) groups.push(personas.slice(i, i + VIEWERS_PER_CALL).map((p) => p.id));
      await enqueue([
        ...Array.from({ length: FACT_PASSES - 1 }, (_, i) => ({ testId: test.id, creativeId: c.id, kind: "facts", payload: { pass: i + 1 } })),
        ...Array.from({ length: RUNS }, (_, run) => groups.map((personaIds) => ({
          testId: test.id, creativeId: c.id, kind: "viewer", payload: { personaIds, run, durationSec: duration },
        }))).flat(),
      ]);
    }
    return facts;
  }

  if (job.kind === "viewer") {
    const ids = Array.isArray(job.payload.personaIds) ? (job.payload.personaIds as string[]) : [String(job.payload.personaId)];
    const group = (test.personas ?? []).filter((p: Persona) => ids.includes(p.id));
    if (!group.length) throw new Error("Viewers not in panel");
    const run = Number(job.payload.run) || 0;
    const rs = await simulateViewers(file, group, { goal, brand: brand.name, durationSec: Number(job.payload.durationSec) || 0 });
    return rs.map((r) => ({ ...r, run }) satisfies PersonaResult);
  }

  throw new Error(`Unknown job kind ${job.kind}`);
}

/** Run one claimed job, record the outcome, and finalize the test if this was its last job. */
export async function runJob(job: Job) {
  try {
    const result = await handle(job);
    await completeJob(job.id, result);
  } catch (e) {
    console.error(`job ${job.kind} ${job.id} failed (attempt ${job.attempts})`, e);
    await failJob(job, e);
  }
  await maybeFinalize(job.testId);
}

async function maybeFinalize(testId: string) {
  const p = await testProgress(testId);
  if (p.total === 0 || p.queued > 0 || p.running > 0) return;
  // Only one worker wins this update, so finalize runs exactly once
  const [won] = await db.update(tests).set({ finalizedAt: new Date() })
    .where(and(eq(tests.id, testId), isNull(tests.finalizedAt))).returning({ id: tests.id });
  if (!won) return;
  try {
    await finalize(testId);
  } catch (e) {
    console.error("finalize failed", e);
    await db.update(tests).set({ status: "failed", error: (e as Error).message.slice(0, 500) }).where(eq(tests.id, testId));
  }
}

/** Steps 4, 7, 8, 9 of the SOP: rubric from facts, blend with viewers, ranges, honest ranking, stamp. */
async function finalize(testId: string) {
  const { test } = await loadTest(testId);
  const goal = test.goal as Goal;
  const items = await db.select().from(creatives).where(eq(creatives.testId, testId));
  const all = await db.select().from(jobs).where(eq(jobs.testId, testId));
  const panelSize = (test.personas ?? []).length || PANEL_SIZE;

  const scored = items.flatMap((c) => {
    const mine = all.filter((j) => j.creativeId === c.id && j.status === "done");
    const factPasses = mine.filter((j) => j.kind === "facts").map((j) => j.result as Facts);
    // A viewer job's result is a list (batched) or, for older runs, a single viewer
    const results = mine.filter((j) => j.kind === "viewer").flatMap((j) => (Array.isArray(j.result) ? j.result : [j.result]) as PersonaResult[]);
    if (!factPasses.length || results.length < Math.max(2, Math.ceil(panelSize * RUNS * 0.25))) return [];
    const facts = mergeFacts(factPasses);
    const duration = c.mediaType === "video" ? facts.durationSec : 0;
    const rubricScores = factPasses.map((f) => scoreRubric(f, goal).score);
    const rubricDetail = scoreRubric(facts, goal);
    const s = summarize({ id: c.id, results, durationSec: duration, goal, rubricScores, blendViewers: BLEND_VIEWERS });
    return [{ id: c.id, c, facts, duration, results, rubricDetail, ...s }];
  });

  if (!scored.length) {
    const firstError = all.find((j) => j.status === "failed")?.lastError;
    throw new Error(firstError ? `No creative could be scored. ${firstError}` : "No creative could be scored");
  }

  const ranked = rankWithTies(scored);
  await db.delete(predictions).where(inArray(predictions.creativeId, items.map((c) => c.id)));
  for (const r of ranked) {
    const { c, facts, duration, results } = r;
    const run0 = results.filter((x) => (x.run ?? 0) === 0);
    await db.update(creatives).set({ durationSec: duration || null, language: facts.spokenLanguage }).where(eq(creatives.id, c.id));
    await db.insert(predictions).values({
      creativeId: c.id,
      score: r.final.mid, scoreLo: r.final.lo, scoreHi: r.final.hi,
      rank: r.rank, tieGroup: r.tieGroup,
      viewerScore: r.viewer.mid, rubricScore: r.rubric.mid,
      confidence: r.stability,
      hookScore: Math.round(r.rates.hook.mid),
      rates: r.rates,
      rubric: r.rubricDetail.rows,
      facts,
      runs: RUNS,
      attentionCurve: retentionCurve(results, duration),
      reasons: [
        ...facts.strengths.map((text) => ({ type: "strength" as const, text })),
        ...facts.issues.map((i) => ({ type: "issue" as const, text: i.text, fix: i.fix, atSec: i.atSec ?? undefined })),
      ],
      breakdown: {
        summary: facts.summary, hook: facts.hookDescription, productFirstSeenSec: facts.productFirstSec,
        language: facts.spokenLanguage, onScreenText: facts.captions === "none" ? "" : `Readable on mute: ${facts.captions}`,
        pacing: `${facts.cutsPer10s} cuts per 10s`, durationSec: duration,
      },
      personaResults: run0.length ? run0 : results,
      modelVersion: `${GEMINI_MODEL}/${METHOD_VERSION}/${RUBRIC_VERSION}`,
    });
  }
  const skipped = items.length - scored.length;
  await db.update(tests).set({
    status: "ready",
    error: skipped ? `${skipped} creative${skipped > 1 ? "s" : ""} couldn't be scored and ${skipped > 1 ? "are" : "is"} left out.` : null,
  }).where(eq(tests.id, testId));
}

/** Progress against the full expected job count (jobs are queued in stages, so the raw total grows). */
export async function progressFor(testId: string) {
  const p = await testProgress(testId);
  const [t] = await db.select({ personas: tests.personas, panelId: tests.panelId }).from(tests).where(eq(tests.id, testId));
  const n = (await db.select({ id: creatives.id }).from(creatives).where(eq(creatives.testId, testId))).length;
  const viewers = Math.ceil((t?.personas?.length || PANEL_SIZE) / VIEWERS_PER_CALL) * RUNS;
  const expected = n * (1 + FACT_PASSES + viewers) + (p.total && !t?.panelId ? 1 : 0);
  return { total: Math.max(p.total, expected), done: p.done, failed: p.failed };
}
