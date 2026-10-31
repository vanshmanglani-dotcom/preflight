"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCw } from "lucide-react";

/** Starts a run, and while one is going, keeps the page fresh until it finishes. */
export function RunControl({ testId, status, hasResults }: { testId: string; status: string; hasResults: boolean }) {
  const router = useRouter();
  const [running, setRunning] = useState(status === "processing");
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => setRunning(status === "processing"), [status]);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(async () => {
      const res = await fetch(`/api/tests/${testId}/status`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      router.refresh();
      if (data.status && data.status !== "processing") setRunning(false);
    }, 4000);
    return () => clearInterval(timer);
  }, [running, testId, router]);

  async function run() {
    setMsg(null);
    const res = await fetch(`/api/tests/${testId}/analyze`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setMsg(data.error ?? "Could not start");
    setRunning(true);
    router.refresh();
  }

  return (
    <div className="flex items-center gap-3">
      {msg && <span className="text-sm text-bad">{msg}</span>}
      <button onClick={run} disabled={running}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-line-strong bg-surface-2 px-3.5 text-sm font-medium transition hover:bg-surface-3 disabled:opacity-50">
        {running ? <Loader2 className="size-4 animate-spin" /> : <RotateCw className="size-4" />}
        {running ? "Simulating..." : hasResults ? "Re-run" : "Run prediction"}
      </button>
    </div>
  );
}
