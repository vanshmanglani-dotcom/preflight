import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { del } from "@vercel/blob";
import { db, schema } from "@/db";
import { getViewer, testInWorkspace } from "@/lib/auth";

export const runtime = "nodejs";

/** Delete a test with its creatives, predictions, results, jobs and stored videos. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await getViewer();
  if (!viewer || !(await testInWorkspace(id, viewer.workspace.id))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const files = await db.select({ url: schema.creatives.fileUrl }).from(schema.creatives).where(eq(schema.creatives.testId, id));
  const blobs = files.map((f) => f.url).filter((u) => /\.blob\.vercel-storage\.com\//.test(u));
  if (blobs.length && process.env.BLOB_READ_WRITE_TOKEN) {
    await del(blobs).catch((e) => console.error("blob delete failed", e));
  }
  await db.delete(schema.tests).where(eq(schema.tests.id, id)); // cascades to creatives, predictions, outcomes, jobs
  return NextResponse.json({ deleted: true });
}
