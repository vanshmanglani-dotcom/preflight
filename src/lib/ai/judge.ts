import { createPartFromUri, createUserContent } from "@google/genai";
import type { Judgement } from "@/db/schema";
import { gemini, GEMINI_MODEL } from "./gemini";
import type { GeminiFile } from "./files";

export const EMOTIONS = [
  "curiosity", "surprise", "joy", "amusement", "desire", "trust", "nostalgia", "inspiration", "warmth",
  "FOMO", "confusion", "boredom", "irritation", "skepticism", "anxiety", "cringe",
] as const;
export const VERDICTS = ["Scale it", "Worth testing", "Needs work", "Kill it"] as const;

const score = { type: "integer", minimum: 0, maximum: 10 };

// Field order matters: the model writes how it FEELS before it is allowed to score anything.
const schema = {
  type: "object",
  properties: {
    firstImpression: {
      type: "object",
      description: "Your honest gut reaction in the first 1-3 seconds, before any analysis.",
      properties: {
        innerVoice: { type: "string", description: "What actually goes through your head, first person, casual, 1-2 lines. Hinglish is fine if that's how you'd think." },
        stopsScrolling: { type: "boolean" },
        atSecond: { type: "number", description: "When you'd decide to stop or swipe" },
      },
      required: ["innerVoice", "stopsScrolling", "atSecond"],
    },
    emotions: {
      type: "array",
      description: "What you felt while watching, in the order you felt it. 2 to 5 entries.",
      items: {
        type: "object",
        properties: {
          emotion: { type: "string", enum: [...EMOTIONS] },
          intensity: { type: "integer", minimum: 1, maximum: 10 },
          atSec: { type: ["number", "null"] },
          trigger: { type: "string", description: "The exact moment or element that caused it" },
        },
        required: ["emotion", "intensity", "atSec", "trigger"],
      },
    },
    feltOverall: { type: "string", description: "How the ad left you feeling when it ended, one line, first person." },
    scores: {
      type: "object",
      description: "Now, and only now, step back as a sharp creative director and score 0-10.",
      properties: { hook: score, clarity: score, emotionalPull: score, desire: score, trust: score, brandRecall: score, callToAction: score },
      required: ["hook", "clarity", "emotionalPull", "desire", "trust", "brandRecall", "callToAction"],
    },
    overall: { type: "integer", minimum: 0, maximum: 100 },
    verdict: { type: "string", enum: [...VERDICTS] },
    oneLiner: { type: "string", description: "The verdict in one punchy line a founder would remember." },
    strengths: { type: "array", items: { type: "string" }, description: "Up to 3, specific." },
    fixes: {
      type: "array",
      description: "Up to 4 concrete fixes, most important first.",
      items: {
        type: "object",
        properties: { atSec: { type: ["number", "null"] }, problem: { type: "string" }, fix: { type: "string" } },
        required: ["atSec", "problem", "fix"],
      },
    },
    bestFor: { type: "string", description: "Who this ad would work best on, one line." },
    durationSec: { type: "number", description: "Length of the ad in seconds (0 for an image)." },
  },
  required: ["firstImpression", "emotions", "feltOverall", "scores", "overall", "verdict", "oneLiner", "strengths", "fixes", "bestFor", "durationSec"],
};

/**
 * Judge one ad the way a person does: feel it first, then think.
 * The model must write its gut reaction and emotions before it scores, so the scores follow the feeling
 * instead of a checklist.
 */
export async function judgeAd(file: GeminiFile, opts: { brand?: string | null } = {}): Promise<Judgement> {
  const prompt = `You are a real person in India scrolling Instagram Reels on your phone at the end of a long day. You have zero patience for ads.
This ad${opts.brand ? ` from "${opts.brand}"` : ""} appears in your feed.

STEP 1: FEEL IT. Don't analyse yet. Watch and listen second by second, as yourself.
- Notice your honest first reaction in the first 1-3 seconds. Do you stop, or does your thumb keep moving?
- Notice every emotion as it shows up: a flicker of curiosity, a laugh, an eye-roll, a "wait, what?", wanting the thing, not believing a claim, boredom creeping in. Say what triggered it and when.
- Say how it left you feeling at the end.
Be blunt and human. Most ads are forgettable; it's fine to feel nothing much.

STEP 2: THINK. Now step back as a sharp, experienced creative director who just watched your reaction.
Score it 0-10 on: hook (first 3 seconds), clarity (do I get what it is), emotionalPull, desire (do I want it), trust (do I believe it), brandRecall (would I remember who it was), callToAction.
Give an overall score 0-100 that reflects how the ad would actually perform with real people, not how well it's made. Be calibrated: 50 is an average ad, 80+ is rare and genuinely great, under 30 means most people scroll past.
Verdict: "Scale it", "Worth testing", "Needs work" or "Kill it". Then the strengths, the most important fixes with timestamps, and who it's best for.
Your scores must agree with what you felt in step 1.`;

  const res = await gemini.models.generateContent({
    model: GEMINI_MODEL,
    contents: createUserContent([createPartFromUri(file.uri, file.mimeType), prompt]),
    config: { responseMimeType: "application/json", responseJsonSchema: schema, temperature: 0.7 },
  });
  const j = JSON.parse(res.text ?? "{}") as Judgement;
  if (!j.firstImpression || !j.scores || typeof j.overall !== "number") throw new Error("The judge returned an incomplete answer");

  const c10 = (n: number) => Math.max(0, Math.min(10, Math.round(Number(n) || 0)));
  return {
    ...j,
    overall: Math.max(0, Math.min(100, Math.round(j.overall))),
    verdict: (VERDICTS as readonly string[]).includes(j.verdict) ? j.verdict : "Needs work",
    scores: Object.fromEntries(Object.entries(j.scores).map(([k, v]) => [k, c10(v as number)])) as Judgement["scores"],
    emotions: (j.emotions ?? []).slice(0, 6).map((e) => ({ ...e, intensity: Math.max(1, Math.min(10, Math.round(e.intensity))) })),
    strengths: (j.strengths ?? []).slice(0, 3),
    fixes: (j.fixes ?? []).slice(0, 4),
  };
}
