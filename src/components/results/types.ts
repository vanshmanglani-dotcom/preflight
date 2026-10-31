import type { CreativeBreakdown, Persona, PersonaResult, Rates, RubricRow } from "@/db/schema";

export type Reason = { type: "strength" | "issue"; text: string; atSec?: number; fix?: string };

export type ResultItem = {
  id: string;
  label: string;
  fileUrl: string;
  mediaType: "video" | "image";
  rank: number | null;
  score: number | null;
  scoreLo: number | null;
  scoreHi: number | null;
  tieGroup: number | null;
  viewerScore: number | null;
  rubricScore: number | null;
  rates: Rates | null;
  rubric: RubricRow[];
  confidence: number | null;
  hookScore: number | null;
  curve: { t: number; retention: number }[];
  reasons: Reason[];
  breakdown: CreativeBreakdown | null;
  personaResults: PersonaResult[];
  outcome: { hookRate: number | null; ctr: number | null; roas: number | null; spend: number | null } | null;
};

export type ResultTest = {
  id: string;
  name: string;
  status: "draft" | "processing" | "ready" | "failed";
  error: string | null;
  goal: "thumbstop" | "clicks" | "purchases";
  brand: string;
  brandId: string;
  audienceLabel: string;
  audienceDescription: string | null;
  personas: Persona[];
  methodVersion: string | null;
  progress: { total: number; done: number; failed: number };
};

export const GOAL_LABEL = { thumbstop: "Stop the scroll", clicks: "Clicks", purchases: "Purchases" } as const;

export function stats(it: ResultItem) {
  const r = it.personaResults;
  const n = r.length || 1;
  const watched = r.map((x) => (x.stopsScrolling ? x.watchedUntilSec : 0));
  return {
    avgWatch: watched.reduce((a, b) => a + b, 0) / n,
    stopRate: r.filter((x) => x.stopsScrolling).length / n,
    click: r.reduce((a, x) => a + x.clickProbability, 0) / n,
    buy: r.reduce((a, x) => a + x.purchaseProbability, 0) / n,
    duration: it.breakdown?.durationSec ?? 0,
  };
}

export function verdict(rank: number | null, total: number): { label: string; tone: "good" | "warn" | "bad" | "neutral" } {
  if (rank == null) return { label: "Not scored", tone: "neutral" };
  const top = Math.max(1, Math.ceil(total / 3));
  if (rank <= top) return { label: "Launch", tone: "good" };
  if (total >= 3 && rank > total - top) return { label: "Don't launch", tone: "bad" };
  return { label: "Test small", tone: "warn" };
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const secs = (x: number) => `${x < 10 ? x.toFixed(1) : Math.round(x)}s`;

/** Other creatives this one can't honestly be separated from (overlapping ranges). */
export function tiedWith(it: ResultItem, all: ResultItem[]) {
  if (it.tieGroup == null) return [];
  return all.filter((o) => o.id !== it.id && o.score != null && o.tieGroup === it.tieGroup);
}
export const rangeText = (it: ResultItem) =>
  it.scoreLo != null && it.scoreHi != null ? `${Math.round(it.scoreLo)}\u2013${Math.round(it.scoreHi)}` : null;
