/** Every result is stamped with this, so old and new methods never get mixed. Bump when the method changes. */
export const METHOD_VERSION = "v0.2-rubric-panel";
export const RUBRIC_VERSION = "r1";

const int = (v: string | undefined, d: number, lo: number, hi: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n) : d;
};

/** Tunable without code changes (Vercel env vars). Defaults sized for a paid Gemini key. */
export const PANEL_SIZE = int(process.env.PREFLIGHT_PANEL_SIZE, 16, 4, 48);
export const RUNS = int(process.env.PREFLIGHT_RUNS, 2, 1, 5);
export const FACT_PASSES = int(process.env.PREFLIGHT_FACT_PASSES, 2, 1, 5);
/** Final score = viewers * BLEND_VIEWERS + rubric * (1 - BLEND_VIEWERS). Recalibrated from backtests. */
export const BLEND_VIEWERS = 0.6;
export const MAX_ATTEMPTS = 4;
export const TESTS_PER_HOUR = 20;
