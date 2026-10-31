import { NextResponse, after } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getViewer, testInWorkspace } from "@/lib/auth";
import { runTest } from "@/lib/pipeline";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await getViewer();
  if (!viewer || !(await testInWorkspace(id, viewer.workspace.id))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json({ error: "Add GEMINI_API_KEY to .env first" }, { status: 400 });
  }
  const [test] = await db.select().from(schema.tests).where(eq(schema.tests.id, id));
  if (!test) return NextResponse.json({ error: "Test not found" }, { status: 404 });
  if (test.status === "processing") return NextResponse.json({ status: "processing" });

  await db.update(schema.tests).set({ status: "processing", error: null }).where(eq(schema.tests.id, id));
  after(() => runTest(id));
  return NextResponse.json({ status: "processing" });
}
