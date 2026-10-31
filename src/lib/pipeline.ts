import { eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { generatePersonas } from "@/lib/ai/personas";
import { analyzeCreative } from "@/lib/ai/analyze";
import { GEMINI_MODEL } from "@/lib/ai/gemini";
import { resolveAudience } from "@/lib/audiences";
import { confidence, hookRate, predictedScore, rankItems, retentionCurve } from "@/lib/scoring";

const { tests, creatives, predictions, brands } = schema;

async function pool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>) {
  const results: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return results;
}

/** Runs the full prediction for one test: personas -> per-creative simulation -> scores -> ranks. */
export async function runTest(testId: string) {
  try {
    const [test] = await db.select().from(tests).where(eq(tests.id, testId));
    if (!test) throw new Error("Test not found");
    const [brand] = await db.select().from(brands).where(eq(brands.id, test.brandId));
    const items = await db.select().from(creatives).where(eq(creatives.testId, testId));
    if (!items.length) throw new Error("This test has no creatives");

    let personas = test.personas;
    if (!personas?.length) {
      personas = await generatePersonas(resolveAudience(test.audience));
      await db.update(tests).set({ personas }).where(eq(tests.id, testId));
    }

    const analysed = await pool(items, 3, async (c) => {
      const a = await analyzeCreative({
        localPath: c.localPath,
        fileUrl: c.fileUrl,
        mimeType: c.mimeType ?? (c.mediaType === "video" ? "video/mp4" : "image/jpeg"),
        personas: personas!,
        goal: test.goal,
        brand: brand?.name ?? "the brand",
      });
      const duration = c.mediaType === "video" ? a.breakdown.durationSec : 0;
      return {
        creative: c,
        analysis: a,
        duration,
        score: predictedScore(a.personaResults, duration, test.goal),
        confidence: confidence(a.personaResults, duration, test.goal),
      };
    });

    const ranked = rankItems(analysed);
    await db.delete(predictions).where(inArray(predictions.creativeId, items.map((c) => c.id)));
    for (const r of ranked) {
      const { analysis: a, creative: c, duration } = r;
      await db.update(creatives)
        .set({ durationSec: duration || null, language: a.breakdown.language })
        .where(eq(creatives.id, c.id));
      await db.insert(predictions).values({
        creativeId: c.id,
        score: r.score,
        confidence: r.confidence,
        rank: r.rank,
        hookScore: Math.round(hookRate(a.personaResults, duration) * 100),
        attentionCurve: retentionCurve(a.personaResults, duration),
        reasons: [
          ...a.strengths.map((text) => ({ type: "strength" as const, text })),
          ...a.issues.map((i) => ({ type: "issue" as const, text: i.text, fix: i.fix, atSec: i.atSec ?? undefined })),
        ],
        breakdown: a.breakdown,
        personaResults: a.personaResults,
        modelVersion: `${GEMINI_MODEL}/v0.1`,
      });
    }
    await db.update(tests).set({ status: "ready", error: null }).where(eq(tests.id, testId));
  } catch (e) {
    console.error("runTest failed", e);
    await db.update(tests)
      .set({ status: "failed", error: (e as Error).message.slice(0, 500) })
      .where(eq(tests.id, testId));
  }
}
