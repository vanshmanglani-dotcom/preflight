import { NextResponse, after } from "next/server";
import { z } from "zod";
import { getViewer } from "@/lib/auth";
import { createExtensionJudgement, kickJudgeWorkers } from "@/lib/judge";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({
  mediaUrl: z.string().url().max(2000),
  pageUrl: z.string().max(2000).optional(),
  adLibraryId: z.string().regex(/^\d{5,25}$/).nullable().optional(),
  brand: z.string().trim().max(80).nullable().optional(),
});

/** Called by the Chrome extension: judge the ad on screen. Returns at once; the result arrives via GET /api/judge/:id. */
export async function POST(req: Request) {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "login", loginUrl: "/login" }, { status: 401 });
  if (!process.env.GEMINI_API_KEY) return NextResponse.json({ error: "Preflight isn't fully set up yet." }, { status: 503 });
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const parsed = Body.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "That doesn't look like an ad Preflight can read." }, { status: 400 });

  try {
    const r = await createExtensionJudgement({ userId: viewer.user.id, isAdmin: viewer.isAdmin, ...parsed.data });
    if (!r.reused) {
      const origin = new URL(req.url).origin;
      after(() => kickJudgeWorkers(origin, 1));
    }
    return NextResponse.json({ id: r.id, reused: r.reused });
  } catch (e) {
    const status = (e as { status?: number }).status ?? 422;
    return NextResponse.json({ error: (e as Error).message }, { status });
  }
}
