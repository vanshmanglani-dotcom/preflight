import type { RubricRow } from "@/db/schema";
import { cx } from "@/components/ui";

/** The 12-point rubric: score dots, the fact behind each score, and how much it counts for this goal. */
export function RubricBreakdown({ rows, score }: { rows: RubricRow[]; score: number | null }) {
  if (!rows.length) return null;
  const sorted = [...rows].sort((a, b) => b.weight - a.weight || a.score - b.score);
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <div>
          <h3 className="font-semibold">Rubric</h3>
          <p className="text-xs text-faint">Scored by fixed rules from observed facts, so it&apos;s the same every run.</p>
        </div>
        {score != null && <p className="text-2xl font-semibold tabular-nums">{Math.round(score)}<span className="text-sm text-faint">/100</span></p>}
      </div>
      <ul className="divide-y divide-line">
        {sorted.map((r) => (
          <li key={r.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-2.5 sm:grid-cols-[170px_1fr_auto]">
            <span className="text-sm">
              {r.label}
              <span className="ml-2 text-[10px] uppercase tracking-wider text-faint">{r.weight === 3 ? "key" : r.weight === 2 ? "" : "minor"}</span>
            </span>
            <span className="order-3 col-span-2 text-xs text-muted sm:order-none sm:col-span-1">{r.evidence}</span>
            <span className="flex gap-1" aria-label={`${r.score} of 4`}>
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={cx("h-2 w-4 rounded-sm", i < r.score ? (r.score >= 3 ? "bg-good" : r.score === 2 ? "bg-warn" : "bg-bad") : "bg-surface-3")} />
              ))}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
