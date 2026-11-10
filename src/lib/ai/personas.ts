import type { Persona } from "@/db/schema";
import { PERSONAS_PER_CALL } from "@/lib/method";
import { gemini, GEMINI_MODEL } from "./gemini";

const schema = {
  type: "object",
  properties: {
    personas: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          age: { type: "integer" },
          city: { type: "string" },
          language: { type: "string" },
          description: { type: "string" },
          scrollHabits: { type: "string" },
        },
        required: ["name", "age", "city", "language", "description", "scrollHabits"],
      },
    },
  },
  required: ["personas"],
};

/** Each batch leans toward a different slice of the audience so a big panel doesn't repeat itself. */
const SLICES = [
  "younger end of the audience, heavy Reels users, short attention spans",
  "older end of the audience, more deliberate, skeptical of ads",
  "tier-2 and tier-3 cities, regional-language speakers",
  "metro professionals with little time, scroll in short bursts",
  "price-sensitive buyers who compare before purchasing",
  "brand-loyal buyers who rarely switch",
  "people who mostly watch with sound off",
  "people who have bought from Instagram/Facebook ads before",
  "people who never click ads and actively dislike them",
  "students and first-jobbers on tight budgets",
  "parents and family decision-makers",
  "early adopters who like trying new products",
  "late-night scrollers, relaxed and less critical",
  "people who shop mostly on marketplaces like Amazon or Flipkart",
  "small-town shoppers who trust word of mouth over ads",
];

async function batch(audience: string, count: number, slice: string): Promise<Omit<Persona, "id">[]> {
  const prompt = `Create ${count} realistic, varied people from this Indian ad audience:
"${audience}"

This group leans toward: ${slice}.
Make them specific and different from each other: different cities, incomes, languages (Hindi, English, Hinglish, regional), attention spans and attitudes to ads. Include skeptics who rarely stop for ads. Avoid stereotypes and flattering descriptions. Keep "description" to one or two sentences.
"scrollHabits" should describe how they actually scroll Instagram Reels / Facebook / YouTube Shorts and what makes them stop.`;
  const res = await gemini.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: { responseMimeType: "application/json", responseJsonSchema: schema, temperature: 1 },
  });
  const parsed = JSON.parse(res.text ?? "{}") as { personas?: Omit<Persona, "id">[] };
  return (parsed.personas ?? []).slice(0, count);
}

/**
 * Create a panel of realistic viewers, in parallel batches. Saved per audience, so every test for
 * that audience uses the same people.
 */
export async function generatePersonas(audience: string, count = 120): Promise<Persona[]> {
  const sizes: number[] = [];
  for (let left = count; left > 0; left -= PERSONAS_PER_CALL) sizes.push(Math.min(PERSONAS_PER_CALL, left));
  const settled = await Promise.allSettled(sizes.map((n, i) => batch(audience, n, SLICES[i % SLICES.length])));
  const people = settled.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  // A panel short by a batch or two is still usable; an empty one is not.
  if (people.length < Math.min(count, Math.ceil(count * 0.6))) {
    const err = settled.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
    throw new Error(`Only ${people.length} of ${count} viewers were created${err ? `: ${(err.reason as Error)?.message}` : ""}`);
  }
  // Stable, unique ids regardless of what the model returned
  return people.slice(0, count).map((p, i) => ({ ...p, id: `p${i + 1}` }));
}
