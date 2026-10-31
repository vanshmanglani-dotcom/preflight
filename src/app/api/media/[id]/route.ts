import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getViewer, testInWorkspace } from "@/lib/auth";

export const runtime = "nodejs";

/** Streams a locally stored creative, with Range support so videos seek properly (Safari needs it). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [c] = await db.select().from(schema.creatives).where(eq(schema.creatives.id, id));
  const viewer = await getViewer();
  if (!c?.localPath || !viewer || !(await testInWorkspace(c.testId, viewer.workspace.id))) {
    return new Response("Not found", { status: 404 });
  }
  const { size } = await stat(c.localPath).catch(() => ({ size: -1 }));
  if (size < 0) return new Response("File missing", { status: 404 });

  const type = c.mimeType ?? "application/octet-stream";
  const range = req.headers.get("range")?.match(/bytes=(\d*)-(\d*)/);
  if (range) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start >= size || start > end) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    const stream = Readable.toWeb(createReadStream(c.localPath, { start, end })) as ReadableStream;
    return new Response(stream, {
      status: 206,
      headers: {
        "Content-Type": type,
        "Content-Length": String(end - start + 1),
        "Content-Range": `bytes ${start}-${end}/${size}`,
        "Accept-Ranges": "bytes",
      },
    });
  }
  const stream = Readable.toWeb(createReadStream(c.localPath)) as ReadableStream;
  return new Response(stream, {
    headers: { "Content-Type": type, "Content-Length": String(size), "Accept-Ranges": "bytes" },
  });
}
