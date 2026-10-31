"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCw } from "lucide-react";

type Progress = { total: number; done: number; failed: number };

/** Starts a run, and while one is going, polls progress (which also nudges the queue if it stalls). */
export function RunControl({ testId, status, hasResults, initialProgress }: { testId: string; status: string; hasResults: boolean; initialProgress?: Progress }) {
  const router = useRouter();
  const [running, setRunning] = useState(status === "processing");
  const [progress, setProgress] = useState<Progress | undefined>(initialProgress);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => setRunning(status === "processing"), [status]);
  useEffect(() => {
    if (!running) return;
    let last = -1;
    const timer = setInterval(async () => {
      const res = await fetch(`/api/tests/${testId}/status`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (data.progress) setProgress(data.progress);
      const done = data.progress ? data.progress.done + data.progress.failed : 0;
      if (done !== last) { last = done; router.refresh(); }
      if (data.status && data.status !== "processing") { setRunning(false); router.refresh(); }
    }, 4000);
    return () => clearInterval(timer);
  }, [running, testId, router]);

  async function run() {
    setMsg(null);
    const res = await fetch(`/api/tests/${testId}/analyze`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setMsg(data.error ?? "Could not start");
    setProgress(undefined);
    setRunning(true);
    router.refresh();
  }

  const pctDone = progress && progress.total ? Math.round(((progress.done + progress.failed) / progress.total) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      {msg && <span className="text-sm text-bad">{msg}</span>}
      <button onClick={run} disabled={running}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-line-strong bg-surface-2 px-3.5 text-sm font-medium transition hover:bg-surface-3 disabled:opacity-60">
        {running ? <Loader2 className="size-4 animate-spin" /> : <RotateCw className="size-4" />}
        {running ? (progress?.total ? `Simulating ${pctDone}%` : "Starting...") : hasResults ? "Re-run" : "Run prediction"}
      </button>
    </div>
  );
}
