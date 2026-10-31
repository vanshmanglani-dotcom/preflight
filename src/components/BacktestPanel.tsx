import { spearman, topKHit } from "@/lib/scoring";

/** Prediction vs reality: the number that proves (or disproves) the product. */
export function BacktestPanel({ metricLabel, items }: {
  metricLabel: string;
  items: { label: string; predictedRank: number; score: number; actual: number }[];
}) {
  if (items.length < 2) {
    return (
      <p className="rounded-xl border border-dashed border-neutral-300 bg-white px-4 py-3 text-sm text-neutral-600">
        Add real {metricLabel.toLowerCase()} for at least 2 creatives below to see how accurate the prediction was.
      </p>
    );
  }
  const rho = spearman(items.map((i) => i.score), items.map((i) => i.actual));
  const hit = topKHit(items);
  const actualOrder = [...items].sort((a, b) => b.actual - a.actual);

  return (
    <div className="space-y-4 rounded-xl border border-neutral-200 bg-white p-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <p className="text-xs text-neutral-500">Real winner in our top {hit?.k}?</p>
          <p className={`text-2xl font-semibold ${hit?.hit ? "text-emerald-700" : "text-red-700"}`}>{hit?.hit ? "Yes" : "No"}</p>
          <p className="text-xs text-neutral-500">Random guess: {Math.round((hit?.randomChance ?? 0) * 100)}% chance</p>
        </div>
        <div>
          <p className="text-xs text-neutral-500">Rank agreement (Spearman)</p>
          <p className="text-2xl font-semibold tabular-nums">{rho ?? "–"}</p>
          <p className="text-xs text-neutral-500">1 = perfect order, 0 = random{rho == null ? " · needs 3+" : ""}</p>
        </div>
        <div>
          <p className="text-xs text-neutral-500">Creatives compared</p>
          <p className="text-2xl font-semibold tabular-nums">{items.length}</p>
          <p className="text-xs text-neutral-500">by real {metricLabel}</p>
        </div>
      </div>
      <table className="w-full text-sm">
        <thead className="text-left text-neutral-500">
          <tr><th className="py-1 font-medium">Actual rank</th><th className="py-1 font-medium">Creative</th><th className="py-1 font-medium">Predicted rank</th><th className="py-1 text-right font-medium">{metricLabel}</th></tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {actualOrder.map((i, idx) => (
            <tr key={i.label}>
              <td className="py-1.5 tabular-nums">#{idx + 1}</td>
              <td className="max-w-56 truncate py-1.5">{i.label}</td>
              <td className={`py-1.5 tabular-nums ${Math.abs(i.predictedRank - (idx + 1)) <= 1 ? "text-emerald-700" : "text-neutral-500"}`}>#{i.predictedRank}</td>
              <td className="py-1.5 text-right tabular-nums">{i.actual}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
