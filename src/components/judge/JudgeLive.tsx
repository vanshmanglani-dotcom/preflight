"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

/** While a judgement is running, refresh the page every few seconds until it's done. */
export function JudgeLive({ status }: { status: string }) {
  const router = useRouter();
  useEffect(() => {
    if (status !== "queued" && status !== "running") return;
    const t = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(t);
  }, [status, router]);
  if (status !== "queued" && status !== "running") return null;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-accent/30 bg-accent/5 px-5 py-4 text-sm">
      <Loader2 className="size-4 animate-spin text-accent" />
      <span>Watching the ad and noting how it feels… This usually takes 20 to 60 seconds.</span>
    </div>
  );
}
