"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { spearman, topKHit, ACTUAL_METRIC } from "@/lib/scoring";
import { cx } from "@/components/ui";
import { OutcomesForm } from "@/components/OutcomesForm";
import type { ResultItem, ResultTest } from "./types";

/** Prediction vs reality: enter real results, see if we called it. */
export function Reality({ test, items }: { test: ResultTest; items: ResultItem[] }) {
  const metric = ACTUAL_METRIC[test.goal];
  const scored = items.filter((i) => i.score != null && i.rank != null);
  const pairs = scored.flatMap((i) => {
    const actual = i.outcome?.[metric.key];
    return actual != null ? [{ ...i, actual }] : [];
  });
  const rho = pairs.length >= 3 ? spearman(pairs.map((p) => p.score!), pairs.map((p) => p.actual)) : null;
  const hit = pairs.length >= 2 ? topKHit(pairs.map((p) => ({ predictedRank: p.rank!, actual: p.actual }))) : null;
  const actualOrder = [...pairs].sort((a, b) => b.actual - a.actual);
  const str = (v: number | null | undefined) => (v == null ? "" : String(v));

  return (
    <div className="space-y-6">
      {hit ? (
        <section className={cx("relative overflow-hidden rounded-3xl border p-6", hit.hit ? "border-good/30 bg-good/5" : "border-bad/30 bg-bad/5")}>
          <div className="flex flex-wrap items-center gap-6">
            {hit.hit ? <CheckCircle2 className="size-10 text-good" /> : <XCircle className="size-10 text-bad" />}
            <div className="min-w-0 flex-1">
              <p className="text-xl font-semibold">{hit.hit ? "Preflight called it." : "Preflight missed this one."}</p>
              <p className="text-sm text-muted">
                The real best performer by {metric.label} was <span className="text-fg">{actualOrder[0]?.label}</span>, predicted #{actualOrder[0]?.rank}.
                A random pick lands in the top {hit.k} {Math.round(hit.randomChance * 100)}% of the time.
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-faint">Rank agreement</p>
              <p className="text-3xl font-semibold tabular-nums">{rho ?? "–"}</p>
              <p className="text-xs text-faint">{rho == null ? "needs 3+ results" : "1 = perfect order"}</p>
            </div>
          </div>
          <div className="mt-6 grid gap-2">
            {actualOrder.map((p, i) => (
              <div key={p.id} className="flex items-center gap-4 rounded-xl bg-bg/50 px-4 py-2.5 text-sm">
                <span className="w-16 text-xs text-faint">Actual #{i + 1}</span>
                <span className="min-w-0 flex-1 truncate">{p.label}</span>
                <span className={cx("text-xs", Math.abs((p.rank ?? 0) - (i + 1)) <= 1 ? "text-good" : "text-muted")}>Predicted #{p.rank}</span>
                <span className="w-16 text-right tabular-nums">{p.actual}</span>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="rounded-3xl border border-dashed border-line-strong p-6">
          <p className="font-semibold">Did the prediction hold up?</p>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Once these ads have run, or if they ran before, add the real numbers below. Judged on <span className="text-fg">{metric.label}</span> for a {test.goal === "thumbstop" ? "stop-the-scroll" : test.goal} test.
            Every result you add makes future predictions more accurate.
          </p>
        </section>
      )}

      <OutcomesForm
        testId={test.id}
        initial={scored.map((c) => ({ creativeId: c.id, label: c.label, hookRate: str(c.outcome?.hookRate), ctr: str(c.outcome?.ctr), roas: str(c.outcome?.roas), spend: str(c.outcome?.spend) }))}
      />
    </div>
  );
}
