import { NextResponse, after } from "next/server";
import { and, count, eq, inArray, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import { getViewer, testInWorkspace } from "@/lib/auth";
import { startTest } from "@/lib/pipeline";
import { kickWorkers } from "@/lib/queue";

export const runtime = "nodejs";
export const maxDuration = 60;
const WORKERS = 8;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await getViewer();
  if (!viewer || !(await testInWorkspace(id, viewer.workspace.id))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json({ error: "Add GEMINI_API_KEY to the environment first" }, { status: 400 });
  }
  // Claim the run atomically, so a double click or two tabs can't start the same test twice
  const [claimed] = await db.update(schema.tests).set({ status: "processing" })
    .where(and(eq(schema.tests.id, id), ne(schema.tests.status, "processing"))).returning({ id: schema.tests.id });
  if (!claimed) {
    // Already "processing". If no work is actually queued or running, it's stuck: let the user restart it.
    const [{ active }] = await db.select({ active: count() }).from(schema.jobs)
      .where(and(eq(schema.jobs.testId, id), inArray(schema.jobs.status, ["queued", "running"])));
    if (active > 0) return NextResponse.json({ status: "processing" });
  }

  try {
    await startTest(id);
  } catch (e) {
    await db.update(schema.tests).set({ status: "failed", error: (e as Error).message.slice(0, 500) }).where(eq(schema.tests.id, id));
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
  const origin = new URL(req.url).origin;
  after(() => kickWorkers(origin, WORKERS));
  return NextResponse.json({ status: "processing" });
}
