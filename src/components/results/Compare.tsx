"use client";

import { useState } from "react";
import { ScoreRing, cx } from "@/components/ui";
import { AttentionChart } from "./AttentionChart";
import { Media } from "./Media";
import { pct, secs, stats, type ResultItem } from "./types";

export function Compare({ items }: { items: ResultItem[] }) {
  const scored = items.filter((i) => i.score != null);
  const [a, setA] = useState(scored[0]?.id);
  const [b, setB] = useState(scored[1]?.id);
  const A = scored.find((i) => i.id === a), B = scored.find((i) => i.id === b);
  if (scored.length < 2 || !A || !B) return <p className="text-muted">Need at least two scored creatives to compare.</p>;
  const sa = stats(A), sb = stats(B);

  const rows: { k: string; a: number; b: number; f: (x: number) => string }[] = [
    { k: "Score", a: A.score ?? 0, b: B.score ?? 0, f: (x) => String(Math.round(x)) },
    { k: "Viewer score", a: A.viewerScore ?? 0, b: B.viewerScore ?? 0, f: (x) => String(Math.round(x)) },
    { k: "Rubric score", a: A.rubricScore ?? 0, b: B.rubricScore ?? 0, f: (x) => String(Math.round(x)) },
    { k: "Hook (3s)", a: A.hookScore ?? 0, b: B.hookScore ?? 0, f: (x) => `${x}%` },
    { k: "Stop rate", a: sa.stopRate, b: sb.stopRate, f: pct },
    ...(A.mediaType === "video" || B.mediaType === "video" ? [{ k: "Avg watch", a: sa.avgWatch, b: sb.avgWatch, f: secs }] : []),
    { k: "Click intent", a: sa.click, b: sb.click, f: pct },
    { k: "Purchase intent", a: sa.buy, b: sb.buy, f: pct },
    { k: "Stability", a: A.confidence ?? 0, b: B.confidence ?? 0, f: pct },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        {[{ it: A, set: setA, other: b }, { it: B, set: setB, other: a }].map(({ it, set, other }, col) => (
          <div key={col} className="space-y-4 rounded-3xl border border-line bg-surface p-5">
            <select value={it.id} onChange={(e) => set(e.target.value)}
              className="h-10 w-full rounded-lg border border-line-strong bg-surface-2 px-3 text-sm outline-none">
              {scored.filter((s) => s.id !== other).map((s) => <option key={s.id} value={s.id}>#{s.rank} {s.label}</option>)}
            </select>
            <div className="flex items-center gap-4">
              <div className="w-32 shrink-0 overflow-hidden rounded-xl bg-black"><div className="aspect-[4/5]"><Media url={it.fileUrl} type={it.mediaType} alt={it.label} /></div></div>
              <div className="min-w-0">
                <p className="font-mono text-xs text-faint">#{it.rank}</p>
                <p className="truncate font-semibold">{it.label}</p>
                <div className="mt-3"><ScoreRing value={it.score ?? 0} size={64} tone={col === 0 ? "accent" : "muted"} /></div>
              </div>
            </div>
            <p className="text-sm text-muted">{it.breakdown?.summary}</p>
          </div>
        ))}
      </div>

      <section className="overflow-hidden rounded-3xl border border-line bg-surface">
        {rows.map((r) => {
          const max = Math.max(r.a, r.b, 1e-9);
          return (
            <div key={r.k} className="grid grid-cols-[1fr_120px_1fr] items-center gap-4 border-b border-line px-5 py-3 last:border-0">
              <div className="flex items-center justify-end gap-3">
                <span className={cx("text-sm tabular-nums", r.a > r.b ? "font-semibold text-accent" : "text-muted")}>{r.f(r.a)}</span>
                <div className="h-1.5 w-full max-w-48 rounded-full bg-surface-3"><div className="ml-auto h-full rounded-full bg-accent" style={{ width: `${(r.a / max) * 100}%` }} /></div>
              </div>
              <span className="text-center text-xs text-faint">{r.k}</span>
              <div className="flex items-center gap-3">
                <div className="h-1.5 w-full max-w-48 rounded-full bg-surface-3"><div className="h-full rounded-full bg-[#8b9bff]" style={{ width: `${(r.b / max) * 100}%` }} /></div>
                <span className={cx("text-sm tabular-nums", r.b > r.a ? "font-semibold text-[#8b9bff]" : "text-muted")}>{r.f(r.b)}</span>
              </div>
            </div>
          );
        })}
      </section>

      {A.curve.length > 1 && B.curve.length > 1 && (
        <section className="rounded-3xl border border-line bg-surface p-5">
          <h3 className="mb-4 font-semibold">Attention, head to head</h3>
          <AttentionChart items={[A, B]} />
        </section>
      )}
    </div>
  );
}
