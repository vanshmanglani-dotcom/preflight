import { NextResponse, after } from "next/server";
import { kickJudgeWorkers, runJudgeWorker } from "@/lib/judge";

export const runtime = "nodejs";
export const maxDuration = 300;

/** Background worker for judgements. Safe to call any time: it only processes queued work. */
export async function POST(req: Request) {
  const origin = new URL(req.url).origin;
  after(async () => {
    const more = await runJudgeWorker(270_000);
    if (more) await kickJudgeWorkers(origin, 1);
  });
  return NextResponse.json({ ok: true }, { status: 202 });
}
