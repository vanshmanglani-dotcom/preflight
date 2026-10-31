import { createPartFromUri, createUserContent, FileState } from "@google/genai";
import type { CreativeBreakdown, Persona, PersonaResult } from "@/db/schema";
import type { Goal } from "@/lib/scoring";
import { gemini, GEMINI_MODEL } from "./gemini";

export type CreativeAnalysis = {
  breakdown: CreativeBreakdown;
  personaResults: PersonaResult[];
  strengths: string[];
  issues: { atSec: number | null; text: string; fix: string }[];
};

const schema = {
  type: "object",
  properties: {
    breakdown: {
      type: "object",
      properties: {
        summary: { type: "string" },
        hook: { type: "string", description: "What happens in the first 3 seconds" },
        productFirstSeenSec: { type: ["number", "null"] },
        language: { type: "string" },
        onScreenText: { type: "string" },
        pacing: { type: "string" },
        durationSec: { type: "number", description: "Video length in seconds; 0 for an image" },
      },
      required: ["summary", "hook", "productFirstSeenSec", "language", "onScreenText", "pacing", "durationSec"],
    },
    personaResults: {
      type: "array",
      items: {
        type: "object",
        properties: {
          personaId: { type: "string" },
          stopsScrolling: { type: "boolean" },
          watchedUntilSec: { type: "number" },
          clickProbability: { type: "number" },
          purchaseProbability: { type: "number" },
          reaction: { type: "string", description: "Their inner monologue, in their own voice, one or two lines" },
          dropOffReason: { type: ["string", "null"] },
        },
        required: ["personaId", "stopsScrolling", "watchedUntilSec", "clickProbability", "purchaseProbability", "reaction", "dropOffReason"],
      },
    },
    strengths: { type: "array", items: { type: "string" } },
    issues: {
      type: "array",
      items: {
        type: "object",
        properties: {
          atSec: { type: ["number", "null"] },
          text: { type: "string" },
          fix: { type: "string" },
        },
        required: ["atSec", "text", "fix"],
      },
    },
  },
  required: ["breakdown", "personaResults", "strengths", "issues"],
};

async function uploadToGemini(source: { localPath?: string | null; url: string }, mimeType: string) {
  let input: string | Blob;
  if (source.localPath) {
    input = source.localPath;
  } else {
    const res = await fetch(source.url);
    if (!res.ok) throw new Error(`Could not download creative (${res.status})`);
    input = new Blob([await res.arrayBuffer()], { type: mimeType });
  }
  let file = await gemini.files.upload({ file: input, config: { mimeType } });
  const started = Date.now();
  while (file.state === FileState.PROCESSING) {
    if (Date.now() - started > 180_000) throw new Error("Gemini took too long to process the video");
    await new Promise((r) => setTimeout(r, 2000));
    file = await gemini.files.get({ name: file.name! });
  }
  if (file.state === FileState.FAILED || !file.uri) throw new Error("Gemini could not process this file");
  return file;
}

const GOAL_TEXT: Record<Goal, string> = {
  thumbstop: "stopping the scroll and holding attention",
  clicks: "getting people to tap / click through",
  purchases: "getting people to actually buy",
};

export async function analyzeCreative(opts: {
  localPath: string | null;
  fileUrl: string;
  mimeType: string;
  personas: Persona[];
  goal: Goal;
  brand: string;
}): Promise<CreativeAnalysis> {
  const file = await uploadToGemini({ localPath: opts.localPath, url: opts.fileUrl }, opts.mimeType);

  const prompt = `You are simulating real people in India scrolling Instagram Reels, Facebook and YouTube Shorts when this ad from "${opts.brand}" appears in their feed. Watch and listen to the full creative, second by second.

The advertiser's goal: ${GOAL_TEXT[opts.goal]}.

The viewers:
${JSON.stringify(opts.personas, null, 2)}

For EACH viewer, decide honestly what they would do:
- stopsScrolling: would they stop at all, or swipe past in under a second?
- watchedUntilSec: the second they would swipe away (use the full length if they finish; 0 if they never stop). For an image, use 0.
- clickProbability and purchaseProbability: 0 to 1, realistic for a feed ad.
- reaction: their honest inner monologue, in their own language style.
- dropOffReason: the specific moment or element that lost them, or null.

Be calibrated, not kind. In real feeds most people swipe past most ads within 1-2 seconds, typical click rates are around 0.5-3%, and purchases are far rarer. A slow intro, a late product reveal, a generic stock look or a hard-to-read caption should cost attention. Judge every viewer independently.

Then give the creative team: the strengths, and the issues with the second they occur and a concrete fix.`;

  const res = await gemini.models.generateContent({
    model: GEMINI_MODEL,
    contents: createUserContent([createPartFromUri(file.uri!, file.mimeType ?? opts.mimeType), prompt]),
    config: { responseMimeType: "application/json", responseJsonSchema: schema, temperature: 0.4 },
  });

  // Clean up the remote copy; we keep our own.
  gemini.files.delete({ name: file.name! }).catch(() => {});

  const out = JSON.parse(res.text ?? "{}") as CreativeAnalysis;
  if (!out.personaResults?.length) throw new Error("Gemini returned no viewer reactions");
  const duration = Math.max(0, out.breakdown?.durationSec ?? 0);
  out.personaResults = out.personaResults.map((r) => ({
    ...r,
    watchedUntilSec: Math.min(Math.max(0, r.watchedUntilSec), duration || 0),
    clickProbability: Math.min(1, Math.max(0, r.clickProbability)),
    purchaseProbability: Math.min(1, Math.max(0, r.purchaseProbability)),
  }));
  return out;
}
