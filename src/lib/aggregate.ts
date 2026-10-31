import type { Facts, PersonaResult, Range } from "@/db/schema";
import { hookRate, predictedScore, type Goal } from "./scoring";

export const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const a = [...xs].sort((x, y) => x - y), m = Math.floor(a.length / 2);
  return a.length % 2 ? a.at(m)! : (a.at(m - 1)! + a.at(m)!) / 2;
};
const quantile = (sorted: number[], q: number) => {
  if (!sorted.length) return 0;
  const pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted.at(lo)! + (sorted.at(hi)! - sorted.at(lo)!) * (pos - lo);
};
const r1 = (n: number) => Math.round(n * 10) / 10;
const r3 = (n: number) => Math.round(n * 1000) / 1000;

/** Deterministic PRNG so the same data always gives the same ranges. */
export function seededRandom(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bootstrap a statistic over viewer reactions: mid = full sample, range = 10th-90th percentile. */
export function bootstrap(results: PersonaResult[], stat: (r: PersonaResult[]) => number, seed: string, B = 400): Range {
  const mid = stat(results);
  if (results.length < 2) return { mid, lo: mid, hi: mid };
  const rand = seededRandom(seed), n = results.length, vals: number[] = [];
  for (let b = 0; b < B; b++) {
    const sample = Array.from({ length: n }, () => results.at(Math.floor(rand() * n))!);
    vals.push(stat(sample));
  }
  vals.sort((a, b) => a - b);
  return { mid, lo: Math.min(mid, quantile(vals, 0.1)), hi: Math.max(mid, quantile(vals, 0.9)) };
}

const mode = <T,>(xs: T[]): T => {
  const counts = new Map<T, number>();
  xs.forEach((x) => counts.set(x, (counts.get(x) ?? 0) + 1));
  let best = xs.at(0) as T, n = 0;
  counts.forEach((c, k) => { if (c > n) { best = k; n = c; } });
  return best;
};
const medOrNull = (xs: (number | null)[]) => {
  const nums = xs.filter((x): x is number => x != null);
  return nums.length > xs.length / 2 ? r1(median(nums)) : null; // a fact counts if most passes saw it
};

/** Merge several fact passes: numbers by median, categories by majority, text from the first pass. */
export function mergeFacts(passes: Facts[]): Facts {
  const first = passes.at(0)!;
  if (passes.length === 1) return first;
  return {
    ...first,
    durationSec: r1(median(passes.map((p) => p.durationSec))),
    hookSec: medOrNull(passes.map((p) => p.hookSec)),
    productFirstSec: medOrNull(passes.map((p) => p.productFirstSec)),
    brandFirstSec: medOrNull(passes.map((p) => p.brandFirstSec)),
    claimSec: medOrNull(passes.map((p) => p.claimSec)),
    brandRepeated: mode(passes.map((p) => p.brandRepeated)),
    claimClarity: mode(passes.map((p) => p.claimClarity)),
    offer: mode(passes.map((p) => p.offer)),
    cta: mode(passes.map((p) => p.cta)),
    captions: mode(passes.map((p) => p.captions)),
    cutsPer10s: r1(median(passes.map((p) => p.cutsPer10s))),
    deadAirSec: r1(median(passes.map((p) => p.deadAirSec))),
    languageFit: mode(passes.map((p) => p.languageFit)),
    socialProof: mode(passes.map((p) => p.socialProof)),
    aspectRatio: mode(passes.map((p) => p.aspectRatio)),
    textUnderUi: mode(passes.map((p) => p.textUnderUi)),
    nativeFeel: mode(passes.map((p) => p.nativeFeel)),
  };
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** All the numbers for one creative, each with an honest range. */
export function summarize(opts: {
  id: string; results: PersonaResult[]; durationSec: number; goal: Goal;
  rubricScores: number[]; blendViewers: number;
}) {
  const { id, results, durationSec, goal, rubricScores, blendViewers } = opts;
  const viewer = bootstrap(results, (r) => predictedScore(r, durationSec, goal), `${id}:score`);
  const hook = bootstrap(results, (r) => hookRate(r, durationSec) * 100, `${id}:hook`);
  const ctr = bootstrap(results, (r) => mean(r.map((x) => x.clickProbability)) * 100, `${id}:ctr`);
  const purchase = bootstrap(results, (r) => mean(r.map((x) => x.purchaseProbability)) * 100, `${id}:buy`);
  const rubric: Range = rubricScores.length
    ? { mid: median(rubricScores), lo: Math.min(...rubricScores), hi: Math.max(...rubricScores) }
    : { mid: 0, lo: 0, hi: 0 };
  const w = rubricScores.length ? blendViewers : 1;
  const blend = (a: number, b: number) => r1(w * a + (1 - w) * b);
  const final: Range = { mid: blend(viewer.mid, rubric.mid), lo: blend(viewer.lo, rubric.lo), hi: blend(viewer.hi, rubric.hi) };
  const round = (x: Range, f = r1): Range => ({ mid: f(x.mid), lo: f(x.lo), hi: f(x.hi) });
  return {
    final,
    viewer: round(viewer),
    rubric: round(rubric),
    rates: { hook: round(hook), ctr: round(ctr, r3), purchase: round(purchase, r3) },
    stability: Math.max(0.2, Math.min(0.95, 1 - (final.hi - final.lo) / 40)),
  };
}

/** Rank by score; neighbours whose ranges overlap share a tie group (we can't honestly separate them). */
export function rankWithTies<T extends { id: string; final: Range }>(items: T[]) {
  const sorted = [...items].sort((a, b) => b.final.mid - a.final.mid || a.id.localeCompare(b.id));
  let group = 0;
  return sorted.map((it, i) => {
    const prev = sorted.at(i - 1);
    if (i > 0 && prev && it.final.hi < prev.final.lo) group++;
    return { ...it, rank: i + 1, tieGroup: group };
  });
}
