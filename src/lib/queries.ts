import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { ACTUAL_METRIC, topKHit } from "@/lib/scoring";
import { progressFor } from "@/lib/pipeline";

const { tests, brands, creatives, predictions, outcomes } = schema;

export type TestSummary = Awaited<ReturnType<typeof listTests>>[number];

/** Tests in a workspace with their brand, creative count, winner and a thumbnail. */
export async function listTests(workspaceId: string, opts: { brandId?: string; limit?: number } = {}) {
  const rows = await db
    .select({ test: tests, brand: brands })
    .from(tests)
    .innerJoin(brands, eq(brands.id, tests.brandId))
    .where(and(eq(brands.workspaceId, workspaceId), opts.brandId ? eq(brands.id, opts.brandId) : undefined))
    .orderBy(desc(tests.createdAt))
    .limit(opts.limit ?? 200);
  if (!rows.length) return [];

  const testIds = rows.map((r) => r.test.id);
  const cs = await db.select().from(creatives).where(inArray(creatives.testId, testIds));
  const ps = cs.length ? await db.select().from(predictions).where(inArray(predictions.creativeId, cs.map((c) => c.id))) : [];
  const predBy = new Map(ps.map((p) => [p.creativeId, p]));

  return rows.map(({ test, brand }) => {
    const mine = cs.filter((c) => c.testId === test.id);
    const ranked = mine
      .map((c) => ({ c, p: predBy.get(c.id) }))
      .filter((x) => x.p)
      .sort((a, b) => (a.p!.rank ?? 99) - (b.p!.rank ?? 99));
    const winner = ranked[0];
    const thumb = winner?.c ?? mine[0];
    return {
      id: test.id,
      name: test.name,
      status: test.status,
      goal: test.goal,
      createdAt: test.createdAt,
      brand: { id: brand.id, name: brand.name },
      creativeCount: mine.length,
      personaCount: test.personas?.length ?? 0,
      winner: winner ? { label: winner.c.label, score: winner.p!.score, hook: winner.p!.hookScore } : null,
      thumb: thumb ? { url: thumb.fileUrl, mediaType: thumb.mediaType } : null,
    };
  });
}

export async function listBrands(workspaceId: string) {
  return db.select({ id: brands.id, name: brands.name }).from(brands).where(eq(brands.workspaceId, workspaceId)).orderBy(brands.name);
}

/** Headline numbers for the dashboard. */
export async function workspaceStats(workspaceId: string) {
  const ts = await db
    .select({ id: tests.id, goal: tests.goal, personas: tests.personas })
    .from(tests).innerJoin(brands, eq(brands.id, tests.brandId))
    .where(eq(brands.workspaceId, workspaceId));
  if (!ts.length) return { tests: 0, creatives: 0, simulatedViews: 0, hitRate: null as null | { hits: number; total: number } };

  const cs = await db.select({ id: creatives.id, testId: creatives.testId }).from(creatives).where(inArray(creatives.testId, ts.map((t) => t.id)));
  const ids = cs.map((c) => c.id);
  const ps = ids.length ? await db.select({ creativeId: predictions.creativeId, rank: predictions.rank }).from(predictions).where(inArray(predictions.creativeId, ids)) : [];
  const os = ids.length ? await db.select().from(outcomes).where(inArray(outcomes.creativeId, ids)).orderBy(desc(outcomes.capturedAt)) : [];

  const personasByTest = new Map(ts.map((t) => [t.id, t.personas?.length ?? 0]));
  const testOf = new Map(cs.map((c) => [c.id, c.testId]));
  const simulatedViews = ps.reduce((n, p) => n + (personasByTest.get(testOf.get(p.creativeId)!) ?? 0), 0);

  // Winner hit rate across tests that have real results for 2+ creatives
  const latestOutcome = new Map<string, (typeof os)[number]>();
  for (const o of os) if (!latestOutcome.has(o.creativeId)) latestOutcome.set(o.creativeId, o);
  let hits = 0, total = 0;
  for (const t of ts) {
    const key = ACTUAL_METRIC[t.goal].key;
    const items = cs.filter((c) => c.testId === t.id).flatMap((c) => {
      const rank = ps.find((p) => p.creativeId === c.id)?.rank;
      const actual = latestOutcome.get(c.id)?.[key];
      return rank != null && actual != null ? [{ predictedRank: rank, actual }] : [];
    });
    if (items.length >= 2) { total++; if (topKHit(items)?.hit) hits++; }
  }
  return { tests: ts.length, creatives: ps.length, simulatedViews, hitRate: total ? { hits, total } : null };
}

/** Everything the results page needs, or null if the test isn't in this workspace. */
export async function getTestBundle(testId: string, workspaceId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(testId)) return null;
  const [row] = await db.select({ test: tests, brand: brands }).from(tests)
    .innerJoin(brands, eq(brands.id, tests.brandId))
    .where(and(eq(tests.id, testId), eq(brands.workspaceId, workspaceId)));
  if (!row) return null;
  const cs = await db.select().from(creatives).where(eq(creatives.testId, testId));
  const ids = cs.map((c) => c.id);
  const ps = ids.length ? await db.select().from(predictions).where(inArray(predictions.creativeId, ids)) : [];
  const os = ids.length ? await db.select().from(outcomes).where(inArray(outcomes.creativeId, ids)).orderBy(desc(outcomes.capturedAt)) : [];
  const predBy = new Map(ps.map((p) => [p.creativeId, p]));
  const outBy = new Map<string, (typeof os)[number]>();
  for (const o of os) if (!outBy.has(o.creativeId)) outBy.set(o.creativeId, o);

  const items = cs
    .map((c) => ({ creative: c, prediction: predBy.get(c.id) ?? null, outcome: outBy.get(c.id) ?? null }))
    .sort((a, b) => (a.prediction?.rank ?? 999) - (b.prediction?.rank ?? 999));
  const progress = await progressFor(testId);
  return { test: row.test, brand: row.brand, items, progress };
}
