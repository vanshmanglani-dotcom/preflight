import { createPartFromUri, createUserContent } from "@google/genai";
import type { Persona, PersonaResult } from "@/db/schema";
import type { Goal } from "@/lib/scoring";
import { gemini, GEMINI_MODEL } from "./gemini";
import type { GeminiFile } from "./files";

const schema = {
  type: "object",
  properties: {
    stopsScrolling: { type: "boolean" },
    watchedUntilSec: { type: "number" },
    clickProbability: { type: "number" },
    purchaseProbability: { type: "number" },
    reaction: { type: "string", description: "Your honest inner monologue, in your own voice, one or two lines" },
    dropOffReason: { type: ["string", "null"] },
  },
  required: ["stopsScrolling", "watchedUntilSec", "clickProbability", "purchaseProbability", "reaction", "dropOffReason"],
};

const GOAL_TEXT: Record<Goal, string> = {
  thumbstop: "stop people scrolling and hold their attention",
  clicks: "get people to tap through",
  purchases: "get people to buy",
};

/**
 * One viewer, one call. The viewer knows only who they are, never what other viewers decided,
 * so their reactions are independent samples rather than one voice in many costumes.
 */
export async function simulateViewer(file: GeminiFile, persona: Persona, opts: { goal: Goal; brand: string; durationSec: number }): Promise<PersonaResult> {
  const prompt = `You are ${persona.name}, ${persona.age}, from ${persona.city}. You speak ${persona.language}.
${persona.description}
How you use social media: ${persona.scrollHabits}

You're scrolling Instagram Reels on your phone. This ad from "${opts.brand}" appears in your feed. The brand wants to ${GOAL_TEXT[opts.goal]}.
Watch and listen to it second by second, as yourself, and decide honestly:
- stopsScrolling: do you stop at all, or swipe past in under a second?
- watchedUntilSec: the second you'd swipe away (the full length if you finish; 0 if you never stop; 0 for an image).
- clickProbability and purchaseProbability: 0 to 1, realistic for you.
- reaction: your honest inner monologue in your own way of speaking.
- dropOffReason: the moment or thing that lost you, or null.

Be yourself, not polite. Real people swipe past most ads within a second or two, click rarely and buy even more rarely.`;
  const res = await gemini.models.generateContent({
    model: GEMINI_MODEL,
    contents: createUserContent([createPartFromUri(file.uri, file.mimeType), prompt]),
    config: { responseMimeType: "application/json", responseJsonSchema: schema, temperature: 0.9 },
  });
  const r = JSON.parse(res.text ?? "{}") as PersonaResult;
  if (typeof r.stopsScrolling !== "boolean") throw new Error("Viewer simulation returned incomplete data");
  const clamp = (n: number) => Math.min(1, Math.max(0, Number(n) || 0));
  return {
    personaId: persona.id,
    stopsScrolling: r.stopsScrolling,
    watchedUntilSec: r.stopsScrolling ? Math.min(Math.max(0, Number(r.watchedUntilSec) || 0), opts.durationSec || 0) : 0,
    clickProbability: clamp(r.clickProbability),
    purchaseProbability: clamp(r.purchaseProbability),
    reaction: String(r.reaction ?? ""),
    dropOffReason: r.dropOffReason ?? null,
  };
}
