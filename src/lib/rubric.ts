import type { Facts, RubricRow } from "@/db/schema";
import type { Goal } from "./scoring";

/** Weight per goal: [stop the scroll, clicks, purchases]. H=3, M=2, L=1. Starting guesses, to be calibrated. */
type Crit = {
  id: string;
  label: string;
  weights: [number, number, number];
  videoOnly?: boolean;
  score: (f: Facts) => [number, string];
};

const s = (n: number | null | undefined) => (n == null ? "never" : `${Math.round(n * 10) / 10}s`);
const isImage = (f: Facts) => !f.durationSec || f.durationSec <= 0;

export const CRITERIA: Crit[] = [
  { id: "hook", label: "Hook speed", weights: [3, 2, 2], score: (f) => {
    if (isImage(f)) return f.hookSec == null ? [1, "No clear attention-grabber"] : [4, "Static: the hook is the image itself"];
    const t = f.hookSec;
    if (t == null) return [0, "No clear hook moment"];
    return [t < 1 ? 4 : t < 2 ? 3 : t <= 3 ? 2 : t <= 5 ? 1 : 0, `First grabbing moment at ${s(t)}`];
  } },
  { id: "product", label: "Product reveal", weights: [2, 3, 3], score: (f) => {
    const t = f.productFirstSec;
    if (t == null) return [0, "Product never clearly shown"];
    if (isImage(f)) return [4, "Product visible in the image"];
    return [t < 2 ? 4 : t < 3 ? 3 : t <= 6 ? 2 : t <= 10 ? 1 : 0, `Product first visible at ${s(t)}`];
  } },
  { id: "brand", label: "Brand visibility", weights: [1, 2, 2], score: (f) => {
    const t = f.brandFirstSec;
    if (t == null) return [0, "Brand never shown"];
    if (t <= 3 && f.brandRepeated) return [4, `Brand at ${s(t)} and again later`];
    if (t <= 3) return [3, `Brand at ${s(t)}`];
    return [2, `Brand first appears at ${s(t)}`];
  } },
  { id: "claim", label: "Message clarity", weights: [2, 3, 3], score: (f) => {
    if (f.claimClarity === "none") return [0, "No clear claim"];
    if (f.claimClarity === "buried") return [2, `Claim buried: ${f.mainClaim ?? "unclear"}`];
    const early = f.claimSec == null || isImage(f) || f.claimSec <= 5;
    return [early ? 4 : 3, `Clear claim${f.claimSec != null && !isImage(f) ? ` at ${s(f.claimSec)}` : ""}: ${f.mainClaim ?? ""}`.trim()];
  } },
  { id: "offer", label: "Offer strength", weights: [1, 3, 3], score: (f) =>
    f.offer === "specific" ? [4, `Specific offer: ${f.offerText ?? ""}`.trim()] : f.offer === "vague" ? [2, `Vague offer: ${f.offerText ?? ""}`.trim()] : [0, "No offer"] },
  { id: "cta", label: "Call to action", weights: [1, 3, 3], score: (f) =>
    f.cta === "clear" ? [4, "Clear call to action"] : f.cta === "end_only" ? [2, "Call to action only at the end"] : [0, "No call to action"] },
  { id: "captions", label: "Sound-off readability", weights: [3, 2, 2], score: (f) =>
    f.captions === "full" ? [4, "Fully readable on mute"] : f.captions === "partial" ? [2, "Partly readable on mute"] : [0, "Message lost on mute"] },
  { id: "pacing", label: "Pacing", weights: [3, 2, 1], videoOnly: true, score: (f) => {
    if (f.deadAirSec > 2) return [0, `${s(f.deadAirSec)} of dead air`];
    const c = f.cutsPer10s;
    if (c < 1) return [1, `Almost static (${c} cuts per 10s)`];
    if (c < 2) return [2, `Slow (${c} cuts per 10s)`];
    if (c <= 5) return [f.deadAirSec <= 1 ? 4 : 3, `Steady (${c} cuts per 10s)`];
    return [3, `Very fast (${c} cuts per 10s)`];
  } },
  { id: "language", label: "Language fit", weights: [2, 2, 2], score: (f) =>
    f.languageFit === "match" ? [4, `${f.spokenLanguage}: matches the audience`] : f.languageFit === "partial" ? [2, `${f.spokenLanguage}: partly fits`] : [0, `${f.spokenLanguage}: doesn't fit the audience`] },
  { id: "proof", label: "Social proof", weights: [1, 2, 3], score: (f) =>
    f.socialProof === "specific" ? [4, "Specific, believable proof"] : f.socialProof === "generic" ? [2, "Generic proof"] : [0, "No social proof"] },
  { id: "format", label: "Format fit", weights: [2, 2, 2], score: (f) => {
    if (f.aspectRatio === "16:9") return [0, "Horizontal 16:9 in a vertical feed"];
    if (f.textUnderUi) return [1, `${f.aspectRatio}, text hidden under app buttons`];
    if (f.aspectRatio === "9:16") return [4, "Native 9:16, clear of the UI"];
    if (f.aspectRatio === "4:5" || f.aspectRatio === "1:1") return [3, `${f.aspectRatio}, clear of the UI`];
    return [1, "Unusual aspect ratio"];
  } },
  { id: "native", label: "Native feel", weights: [3, 2, 2], score: (f) =>
    f.nativeFeel === "native" ? [4, "Feels like a creator post"] : f.nativeFeel === "mixed" ? [2, "Part content, part ad"] : [0, "Obvious ad"] },
];

const GOAL_INDEX: Record<Goal, 0 | 1 | 2> = { thumbstop: 0, clicks: 1, purchases: 2 };

/** Plain-code scoring: the same facts always give the same rubric. */
export function scoreRubric(f: Facts, goal: Goal): { rows: RubricRow[]; score: number } {
  const g = GOAL_INDEX[goal];
  const rows = CRITERIA.filter((c) => !(c.videoOnly && isImage(f))).map((c) => {
    const [score, evidence] = c.score(f);
    return { id: c.id, label: c.label, score, evidence, weight: c.weights[g] };
  });
  const got = rows.reduce((a, r) => a + r.score * r.weight, 0);
  const max = rows.reduce((a, r) => a + 4 * r.weight, 0);
  return { rows, score: max ? Math.round((got / max) * 1000) / 10 : 0 };
}
