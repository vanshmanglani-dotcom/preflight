import { FileState } from "@google/genai";
import { gemini } from "./gemini";

const TTL_MS = 40 * 3600 * 1000; // Gemini keeps uploaded files ~48h; refresh well before that

export type GeminiFile = { name: string; uri: string; mimeType: string };

/** Upload a creative to Gemini once and wait until it's ready. */
export async function uploadCreative(source: { localPath?: string | null; url: string; mimeType: string }): Promise<GeminiFile> {
  let input: string | Blob;
  if (source.localPath) input = source.localPath;
  else {
    const res = await fetch(source.url);
    if (!res.ok) throw new Error(`Could not download creative (${res.status})`);
    input = new Blob([await res.arrayBuffer()], { type: source.mimeType });
  }
  let file = await gemini.files.upload({ file: input, config: { mimeType: source.mimeType } });
  const started = Date.now();
  while (file.state === FileState.PROCESSING) {
    if (Date.now() - started > 150_000) throw new Error("Gemini took too long to process the video");
    await new Promise((r) => setTimeout(r, 2000));
    file = await gemini.files.get({ name: file.name! });
  }
  if (file.state === FileState.FAILED || !file.uri || !file.name) throw new Error("Gemini could not process this file");
  return { name: file.name, uri: file.uri, mimeType: file.mimeType ?? source.mimeType };
}

export const isFresh = (uploadedAt: Date | null | undefined) => !!uploadedAt && Date.now() - uploadedAt.getTime() < TTL_MS;
