import type { Persona } from "@/db/schema";
import { gemini, GEMINI_MODEL } from "./gemini";

const schema = {
  type: "object",
  properties: {
    personas: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          age: { type: "integer" },
          city: { type: "string" },
          language: { type: "string" },
          description: { type: "string" },
          scrollHabits: { type: "string" },
        },
        required: ["id", "name", "age", "city", "language", "description", "scrollHabits"],
      },
    },
  },
  required: ["personas"],
};

/** Create a panel of realistic viewers. Saved per audience, so every test for that audience uses the same people. */
export async function generatePersonas(audience: string, count = 8): Promise<Persona[]> {
  const prompt = `Create ${count} realistic, varied people from this Indian ad audience:
"${audience}"

Make them specific and different from each other: different cities, incomes, languages (Hindi, English, Hinglish, regional), attention spans and attitudes to ads. Include at least two skeptics who rarely stop for ads. Avoid stereotypes and flattering descriptions.
"scrollHabits" should describe how they actually scroll Instagram Reels / Facebook / YouTube Shorts and what makes them stop.
Use ids p1..p${count}.`;

  const res = await gemini.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: { responseMimeType: "application/json", responseJsonSchema: schema, temperature: 0.9 },
  });
  const parsed = JSON.parse(res.text ?? "{}") as { personas?: Persona[] };
  if (!parsed.personas?.length) throw new Error("Gemini returned no personas");
  // Stable, unique ids regardless of what the model returned
  return parsed.personas.slice(0, count).map((p, i) => ({ ...p, id: `p${i + 1}` }));
}
