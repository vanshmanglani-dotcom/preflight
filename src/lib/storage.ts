import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

// Local-disk storage for the MVP. Swap for Vercel Blob / S3 before deploying.
export const UPLOAD_ROOT = path.join(process.cwd(), "uploads");

export async function saveUpload(testId: string, file: File) {
  const dir = path.join(UPLOAD_ROOT, testId);
  await mkdir(dir, { recursive: true });
  const ext = path.extname(file.name).toLowerCase() || (file.type.startsWith("video") ? ".mp4" : ".jpg");
  const filePath = path.join(dir, `${randomUUID()}${ext}`);
  await writeFile(filePath, Buffer.from(await file.arrayBuffer()));
  return filePath;
}
