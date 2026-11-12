import { NextResponse, after } from "next/server";
import { getViewer } from "@/lib/auth";
import { kickJudgeWorkers, loadJudgementFor } from "@/lib/judge";

export const runtime = "nodejs";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "login" }, { status: 401 });
  const { id } = await params;
  const j = await loadJudgementFor(id, viewer);
  if (!j) return NextResponse.json({ error: "Not found" }, { status: 404 });
  // Watchdog: if it has sat in the queue for a while, make sure a worker is on it
  if (j.status === "queued" && Date.now() - j.createdAt.getTime() > 20_000) {
    const origin = new URL(req.url).origin;
    after(() => kickJudgeWorkers(origin, 1));
  }
  const r = j.result;
  return NextResponse.json({
    id: j.id, status: j.status, error: j.status === "failed" ? j.error : null,
    mediaUrl: j.mediaUrl, mediaType: j.mediaType, reportUrl: `/app/judge/${j.id}`,
    summary: r ? {
      overall: r.overall, verdict: r.verdict, oneLiner: r.oneLiner, innerVoice: r.firstImpression.innerVoice,
      stopsScrolling: r.firstImpression.stopsScrolling,
      emotions: r.emotions.slice(0, 3).map((e) => ({ emotion: e.emotion, intensity: e.intensity })),
      scores: { hook: r.scores.hook, emotionalPull: r.scores.emotionalPull, desire: r.scores.desire },
    } : null,
  });
}
