import { GoogleGenAI } from "@google/genai";

// Gemini reads video + audio directly, so the hook, pacing and Hindi voiceover
// can be judged second by second without splitting frames ourselves.
export const gemini = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const GEMINI_MODEL = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";
