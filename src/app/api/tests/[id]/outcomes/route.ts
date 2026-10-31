import { NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { getViewer, testInWorkspace } from "@/lib/auth";

const num = z.number().finite().nonnegative().nullable().optional();
const Body = z.object({
  outcomes: z.array(z.object({
    creativeId: z.string().uuid(),
    spend: num, impressions: num, ctr: num, hookRate: num, roas: num,
  })),
});

/** Save real results (entered by hand for now; Meta sync later). Percentages are stored as entered, e.g. 1.8 = 1.8%. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await getViewer();
  if (!viewer || !(await testInWorkspace(id, viewer.workspace.id))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid numbers" }, { status: 400 });

  const owned = await db.select({ id: schema.creatives.id }).from(schema.creatives)
    .where(eq(schema.creatives.testId, id));
  const ownedIds = new Set(owned.map((c) => c.id));
  const rows = parsed.data.outcomes.filter((o) => ownedIds.has(o.creativeId));
  if (!rows.length) return NextResponse.json({ error: "No matching creatives" }, { status: 400 });

  await db.delete(schema.outcomes).where(and(
    inArray(schema.outcomes.creativeId, rows.map((r) => r.creativeId)),
    eq(schema.outcomes.source, "manual"),
  ));
  const toInsert = rows.filter((r) => [r.ctr, r.hookRate, r.roas, r.spend, r.impressions].some((v) => v != null));
  if (toInsert.length) {
    await db.insert(schema.outcomes).values(toInsert.map((r) => ({
      creativeId: r.creativeId,
      source: "manual",
      spend: r.spend ?? null,
      impressions: r.impressions != null ? Math.round(r.impressions) : null,
      ctr: r.ctr ?? null,
      hookRate: r.hookRate ?? null,
      roas: r.roas ?? null,
    })));
  }
  return NextResponse.json({ saved: toInsert.length });
}
