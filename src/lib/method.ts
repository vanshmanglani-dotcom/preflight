/** Every result is stamped with this, so old and new methods never get mixed. Bump when the method changes. */
export const METHOD_VERSION = "v0.3-panel-100";
export const RUBRIC_VERSION = "r1";

const int = (v: string | undefined, d: number, lo: number, hi: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n) : d;
};

/** Tunable without code changes (Vercel env vars). Defaults sized for a paid Gemini key. */
export const PANEL_SIZE = int(process.env.PREFLIGHT_PANEL_SIZE, 120, 4, 300);
/** Each viewer watches each ad this many times. With a 100+ panel, one run is plenty. */
export const RUNS = int(process.env.PREFLIGHT_RUNS, 1, 1, 5);
/**
 * Viewers judged per Gemini call. Each viewer is still judged on their own (separate answers, no
 * group discussion), but batching keeps a 100+ panel affordable and inside rate limits. Set to 1 for
 * strictly one call per viewer.
 */
export const VIEWERS_PER_CALL = int(process.env.PREFLIGHT_VIEWERS_PER_CALL, 6, 1, 12);
/** Personas created per Gemini call when building a panel. */
export const PERSONAS_PER_CALL = 20;
export const FACT_PASSES = int(process.env.PREFLIGHT_FACT_PASSES, 2, 1, 5);
/** Final score = viewers * BLEND_VIEWERS + rubric * (1 - BLEND_VIEWERS). Recalibrated from backtests. */
export const BLEND_VIEWERS = 0.6;
export const MAX_ATTEMPTS = 4;
export const TESTS_PER_HOUR = 20;
