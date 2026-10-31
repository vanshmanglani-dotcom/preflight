import { NextResponse, after } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getViewer, testInWorkspace } from "@/lib/auth";
import { isStalled, kickWorkers } from "@/lib/queue";
import { progressFor } from "@/lib/pipeline";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await getViewer();
  if (!viewer || !(await testInWorkspace(id, viewer.workspace.id))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const [test] = await db.select({ status: schema.tests.status, error: schema.tests.error })
    .from(schema.tests).where(eq(schema.tests.id, id));
  const progress = await progressFor(id);
  // Watchdog: if work is waiting and no worker is on it, start one.
  if (test?.status === "processing" && (await isStalled(id))) {
    const origin = new URL(req.url).origin;
    after(() => kickWorkers(origin, 2));
  }
  return NextResponse.json({ ...test, progress });
}
