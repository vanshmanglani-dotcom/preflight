import type { PersonaResult } from "@/db/schema";

export type Goal = "thumbstop" | "clicks" | "purchases";

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const stdev = (xs: number[]) => {
  const m = mean(xs);
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)));
};

const watched = (r: PersonaResult) => (r.stopsScrolling ? Math.max(0, r.watchedUntilSec) : 0);

/** Share of simulated viewers still watching at each second. */
export function retentionCurve(results: PersonaResult[], durationSec: number) {
  if (!results.length) return [];
  const end = Math.max(0, Math.min(Math.ceil(durationSec), 90));
  const curve = [];
  for (let t = 0; t <= end; t++) {
    const still = t === 0
      ? results.filter((r) => r.stopsScrolling).length
      : results.filter((r) => watched(r) >= t).length;
    curve.push({ t, retention: still / results.length });
  }
  return curve;
}

/** Share of viewers who stop and are still watching at 3s (or who stop, for images). */
export function hookRate(results: PersonaResult[], durationSec: number) {
  if (!results.length) return 0;
  const mark = durationSec > 0 ? Math.min(3, durationSec) : 0;
  const hooked = results.filter((r) => r.stopsScrolling && (mark === 0 || watched(r) >= mark));
  return hooked.length / results.length;
}

function personaComposite(r: PersonaResult, durationSec: number, goal: Goal) {
  const hook = r.stopsScrolling && (durationSec === 0 || watched(r) >= Math.min(3, durationSec)) ? 1 : 0;
  const watch = durationSec > 0 ? clamp(watched(r) / durationSec) : hook;
  const click = clamp(r.clickProbability);
  const buy = clamp(r.purchaseProbability);
  if (goal === "thumbstop") return 0.6 * hook + 0.4 * watch;
  if (goal === "clicks") return 0.35 * hook + 0.15 * watch + 0.5 * click;
  return 0.3 * hook + 0.3 * click + 0.4 * buy;
}

/** 0-100 score for ranking creatives within one test, weighted by the test's goal. */
export function predictedScore(results: PersonaResult[], durationSec: number, goal: Goal) {
  return Math.round(100 * mean(results.map((r) => personaComposite(r, durationSec, goal))) * 10) / 10;
}

/** 0.2-0.95: high when personas agree and there are enough of them. */
export function confidence(results: PersonaResult[], durationSec: number, goal: Goal) {
  if (!results.length) return 0.2;
  const spread = stdev(results.map((r) => personaComposite(r, durationSec, goal)));
  const sizeFactor = clamp(results.length / 8);
  return Math.round(clamp((1 - spread) * sizeFactor, 0.2, 0.95) * 100) / 100;
}

/** Assign rank 1..n by score (ties broken by confidence). */
export function rankItems<T extends { score: number; confidence: number }>(items: T[]) {
  return [...items]
    .sort((a, b) => b.score - a.score || b.confidence - a.confidence)
    .map((item, i) => ({ ...item, rank: i + 1 }));
}

// ---------- Backtest metrics: prediction vs reality ----------

function ranks(values: number[]) {
  const order = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const r = new Array(values.length).fill(0);
  let k = 0;
  while (k < order.length) {
    let j = k;
    while (j + 1 < order.length && order[j + 1].v === order[k].v) j++;
    const avg = (k + j) / 2 + 1; // average rank for ties
    for (let m = k; m <= j; m++) r[order[m].i] = avg;
    k = j + 1;
  }
  return r;
}

/** Spearman rank correlation, -1..1. Null when fewer than 3 pairs or no variation. */
export function spearman(predicted: number[], actual: number[]) {
  const n = predicted.length;
  if (n < 3 || n !== actual.length) return null;
  const a = ranks(predicted), b = ranks(actual);
  const ma = mean(a), mb = mean(b);
  const cov = a.reduce((s, x, i) => s + (x - ma) * (b[i] - mb), 0);
  const va = Math.sqrt(a.reduce((s, x) => s + (x - ma) ** 2, 0));
  const vb = Math.sqrt(b.reduce((s, x) => s + (x - mb) ** 2, 0));
  if (va === 0 || vb === 0) return null;
  return Math.round((cov / (va * vb)) * 100) / 100;
}

/** Did the real best performer land in our predicted top k? Plus the random-chance baseline. */
export function topKHit(items: { predictedRank: number; actual: number }[], k = 3) {
  if (!items.length) return null;
  const best = items.reduce((a, b) => (b.actual > a.actual ? b : a));
  const kk = Math.min(k, items.length);
  return { hit: best.predictedRank <= kk, k: kk, randomChance: kk / items.length };
}

export const ACTUAL_METRIC: Record<Goal, { key: "hookRate" | "ctr" | "roas"; label: string }> = {
  thumbstop: { key: "hookRate", label: "Hook rate" },
  clicks: { key: "ctr", label: "CTR" },
  purchases: { key: "roas", label: "ROAS" },
};
