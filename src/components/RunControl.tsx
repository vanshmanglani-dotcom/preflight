"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function RunControl({ testId, status, error, hasResults }: {
  testId: string; status: string; error: string | null; hasResults: boolean;
}) {
  const router = useRouter();
  const [running, setRunning] = useState(status === "processing");
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(async () => {
      const res = await fetch(`/api/tests/${testId}/status`, { cache: "no-store" });
      const data = await res.json();
      if (data.status !== "processing") {
        setRunning(false);
        router.refresh();
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [running, testId, router]);

  async function run() {
    setMsg(null);
    const res = await fetch(`/api/tests/${testId}/analyze`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) return setMsg(data.error ?? "Could not start");
    setRunning(true);
  }

  if (running) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
        Simulating viewers for each creative. Usually 1-3 minutes; this page updates on its own.
      </div>
    );
  }
  return (
    <div className="space-y-2">
      {status === "failed" && error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">Last run failed: {error}</p>
      )}
      {msg && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{msg}</p>}
      <button onClick={run} className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium hover:border-neutral-900">
        {hasResults ? "Re-run prediction" : "Run prediction"}
      </button>
    </div>
  );
}
