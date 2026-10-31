import { NextResponse, after } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getViewer, testInWorkspace } from "@/lib/auth";
import { startTest } from "@/lib/pipeline";
import { kickWorkers } from "@/lib/queue";

export const runtime = "nodejs";
export const maxDuration = 60;
const WORKERS = 4;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await getViewer();
  if (!viewer || !(await testInWorkspace(id, viewer.workspace.id))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json({ error: "Add GEMINI_API_KEY to the environment first" }, { status: 400 });
  }
  const [test] = await db.select().from(schema.tests).where(eq(schema.tests.id, id));
  if (test?.status === "processing") return NextResponse.json({ status: "processing" });

  try {
    await startTest(id);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
  const origin = new URL(req.url).origin;
  after(() => kickWorkers(origin, WORKERS));
  return NextResponse.json({ status: "processing" });
}
