import { createPartFromUri, createUserContent } from "@google/genai";
import type { Facts } from "@/db/schema";
import { gemini, GEMINI_MODEL } from "./gemini";
import type { GeminiFile } from "./files";

const num = { type: "number" }, numOrNull = { type: ["number", "null"] }, str = { type: "string" }, strOrNull = { type: ["string", "null"] };
const en = (...v: string[]) => ({ type: "string", enum: v });

const schema = {
  type: "object",
  properties: {
    durationSec: { ...num, description: "Length in seconds; 0 for a still image" },
    hookSec: { ...numOrNull, description: "Second of the first attention-grabbing moment (movement, face, bold text, sound). 0 for a striking image. null if none" },
    productFirstSec: { ...numOrNull, description: "Second the product is first clearly visible. null if never" },
    brandFirstSec: { ...numOrNull, description: "Second the brand name or logo first appears. null if never" },
    brandRepeated: { type: "boolean", description: "Brand shown or said more than once" },
    claimClarity: en("none", "buried", "clear"),
    claimSec: { ...numOrNull, description: "Second the main claim is first stated" },
    mainClaim: strOrNull,
    offer: en("none", "vague", "specific"),
    offerText: strOrNull,
    cta: en("none", "end_only", "clear"),
    captions: { ...en("none", "partial", "full"), description: "Can the message be understood with sound off?" },
    cutsPer10s: { ...num, description: "Average number of cuts or scene changes per 10 seconds; 0 for an image" },
    deadAirSec: { ...num, description: "Longest stretch with nothing new happening, in seconds; 0 for an image" },
    spokenLanguage: { ...str, description: "Main language spoken or written, e.g. Hindi, Hinglish, English, Tamil" },
    languageFit: { ...en("mismatch", "partial", "match"), description: "Does the language match how this audience talks?" },
    socialProof: en("none", "generic", "specific"),
    aspectRatio: en("9:16", "4:5", "1:1", "16:9", "other"),
    textUnderUi: { type: "boolean", description: "Important text in the bottom 20% or right edge where feed buttons cover it" },
    nativeFeel: { ...en("ad", "mixed", "native"), description: "ad = obvious polished ad; native = looks like a creator post" },
    summary: { ...str, description: "One sentence describing the creative" },
    hookDescription: { ...str, description: "What happens in the first 3 seconds" },
    strengths: { type: "array", items: str },
    issues: { type: "array", items: { type: "object", properties: { atSec: numOrNull, text: str, fix: str }, required: ["atSec", "text", "fix"] } },
  },
  required: ["durationSec", "hookSec", "productFirstSec", "brandFirstSec", "brandRepeated", "claimClarity", "claimSec", "mainClaim", "offer", "offerText", "cta", "captions", "cutsPer10s", "deadAirSec", "spokenLanguage", "languageFit", "socialProof", "aspectRatio", "textUnderUi", "nativeFeel", "summary", "hookDescription", "strengths", "issues"],
};

/** Step 3 of the SOP: record checkable facts, at temperature 0. The rubric is computed from these in plain code. */
export async function extractFacts(file: GeminiFile, opts: { audience: string; brand: string }): Promise<Facts> {
  const prompt = `You are an exacting media analyst. Watch and listen to this entire ad from "${opts.brand}". Report only what you can observe; do not judge whether it is good.

Audience it targets: ${opts.audience}

Rules:
- Times are in seconds from the start, to one decimal place.
- If something never happens, use null, not a guess.
- "issues" are concrete problems a creative team could fix, each with the second it occurs and a specific fix. "strengths" are what clearly works. Keep each to one sentence.`;
  const res = await gemini.models.generateContent({
    model: GEMINI_MODEL,
    contents: createUserContent([createPartFromUri(file.uri, file.mimeType), prompt]),
    config: { responseMimeType: "application/json", responseJsonSchema: schema, temperature: 0 },
  });
  const f = JSON.parse(res.text ?? "{}") as Facts;
  if (typeof f.durationSec !== "number") throw new Error("Fact extraction returned incomplete data");
  f.durationSec = Math.max(0, f.durationSec);
  f.cutsPer10s = Math.max(0, f.cutsPer10s ?? 0);
  f.deadAirSec = Math.max(0, f.deadAirSec ?? 0);
  f.strengths ??= [];
  f.issues ??= [];
  return f;
}
