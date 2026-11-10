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

const batchSchema = {
  type: "object",
  properties: {
    viewers: {
      type: "array",
      items: {
        type: "object",
        properties: { viewerId: { type: "string" }, ...schema.properties },
        required: ["viewerId", ...schema.required],
      },
    },
  },
  required: ["viewers"],
};

/**
 * Several viewers in one call, each judged separately. They don't know each other or see each
 * other's answers; the batch only saves calls. Viewers the model skips are retried one by one.
 */
export async function simulateViewers(file: GeminiFile, personas: Persona[], opts: { goal: Goal; brand: string; durationSec: number }): Promise<PersonaResult[]> {
  if (personas.length === 1) return [await simulateViewer(file, personas[0], opts)];
  const people = personas.map((p) => `[${p.id}] ${p.name}, ${p.age}, ${p.city}. Speaks ${p.language}. ${p.description} Scrolling: ${p.scrollHabits}`).join("\n");
  const prompt = `This ad from "${opts.brand}" appears in the Instagram Reels feed of each person below. The brand wants to ${GOAL_TEXT[opts.goal]}.
These people are strangers in different places. They never see each other's reactions. Judge each one completely on their own, as if they were the only viewer.

${people}

For EACH person (use their id in brackets as viewerId), watch and listen second by second as that person and decide honestly:
- stopsScrolling: do they stop at all, or swipe past in under a second?
- watchedUntilSec: the second they'd swipe away (full length if they finish; 0 if they never stop; 0 for an image).
- clickProbability and purchaseProbability: 0 to 1, realistic for them.
- reaction: their honest inner monologue in their own way of speaking.
- dropOffReason: the moment or thing that lost them, or null.

Don't make the group agree. Real people swipe past most ads within a second or two, click rarely and buy even more rarely, and different people react very differently.`;
  const res = await gemini.models.generateContent({
    model: GEMINI_MODEL,
    contents: createUserContent([createPartFromUri(file.uri, file.mimeType), prompt]),
    config: { responseMimeType: "application/json", responseJsonSchema: batchSchema, temperature: 0.9 },
  });
  const parsed = JSON.parse(res.text ?? "{}") as { viewers?: (PersonaResult & { viewerId: string })[] };
  const clamp = (n: number) => Math.min(1, Math.max(0, Number(n) || 0));
  const byId = new Map<string, PersonaResult>();
  for (const r of parsed.viewers ?? []) {
    if (typeof r.stopsScrolling !== "boolean" || !personas.some((p) => p.id === r.viewerId) || byId.has(r.viewerId)) continue;
    byId.set(r.viewerId, {
      personaId: r.viewerId,
      stopsScrolling: r.stopsScrolling,
      watchedUntilSec: r.stopsScrolling ? Math.min(Math.max(0, Number(r.watchedUntilSec) || 0), opts.durationSec || 0) : 0,
      clickProbability: clamp(r.clickProbability),
      purchaseProbability: clamp(r.purchaseProbability),
      reaction: String(r.reaction ?? ""),
      dropOffReason: r.dropOffReason ?? null,
    });
  }
  if (byId.size === 0) throw new Error("Viewer simulation returned no usable answers");
  // Fill in anyone the model skipped, one at a time
  const missing = personas.filter((p) => !byId.has(p.id));
  for (const p of missing) {
    try { byId.set(p.id, await simulateViewer(file, p, opts)); } catch { /* left out; finalize tolerates a few gaps */ }
  }
  return personas.flatMap((p) => byId.get(p.id) ?? []);
}
