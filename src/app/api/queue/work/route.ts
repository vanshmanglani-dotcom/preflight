import { NextResponse, after } from "next/server";
import { claimJob, kickWorkers, nextDueIn } from "@/lib/queue";
import { runJob } from "@/lib/pipeline";

export const runtime = "nodejs";
export const maxDuration = 300;

const BUDGET_MS = 240_000;

/**
 * Background worker. Claims and runs jobs until the queue is empty or its time budget is used,
 * then hands off to a fresh worker if work remains. Safe to call any time: it only runs queued jobs.
 */
export async function POST(req: Request) {
  const origin = new URL(req.url).origin;
  after(async () => {
    const deadline = Date.now() + BUDGET_MS;
    while (Date.now() < deadline) {
      const job = await claimJob();
      if (job) { await runJob(job); continue; }
      const due = await nextDueIn();
      if (due == null) return; // queue empty: done
      const waitMs = due * 1000 + 250;
      if (Date.now() + waitMs > deadline - 5_000) break; // next job is beyond this worker's budget
      await new Promise((r) => setTimeout(r, Math.min(waitMs, 60_000)));
    }
    if ((await nextDueIn()) != null) await kickWorkers(origin, 1);
  });
  return NextResponse.json({ ok: true }, { status: 202 });
}
