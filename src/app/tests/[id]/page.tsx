import { notFound } from "next/navigation";
import { desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { StatusPill } from "@/components/StatusPill";
import { RunControl } from "@/components/RunControl";
import { CreativeCard } from "@/components/CreativeCard";
import { OutcomesForm } from "@/components/OutcomesForm";
import { BacktestPanel } from "@/components/BacktestPanel";
import { ACTUAL_METRIC } from "@/lib/scoring";
import { AUDIENCE_PRESETS } from "@/lib/audiences";

export const dynamic = "force-dynamic";

const GOAL_LABEL = { thumbstop: "Stop the scroll", clicks: "Clicks", purchases: "Purchases" } as const;

export default async function TestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [test] = await db.select().from(schema.tests).where(eq(schema.tests.id, id));
  if (!test) notFound();
  const [brand] = await db.select().from(schema.brands).where(eq(schema.brands.id, test.brandId));
  const items = await db.select().from(schema.creatives).where(eq(schema.creatives.testId, id));
  const ids = items.map((c) => c.id);
  const preds = ids.length ? await db.select().from(schema.predictions).where(inArray(schema.predictions.creativeId, ids)) : [];
  const outs = ids.length
    ? await db.select().from(schema.outcomes).where(inArray(schema.outcomes.creativeId, ids)).orderBy(desc(schema.outcomes.capturedAt))
    : [];

  const predBy = new Map(preds.map((p) => [p.creativeId, p]));
  const outBy = new Map<string, (typeof outs)[number]>();
  for (const o of outs) if (!outBy.has(o.creativeId)) outBy.set(o.creativeId, o); // latest first

  const ranked = [...items].sort((a, b) => (predBy.get(a.id)?.rank ?? 999) - (predBy.get(b.id)?.rank ?? 999));
  const metric = ACTUAL_METRIC[test.goal];
  const backtestItems = ranked.flatMap((c) => {
    const p = predBy.get(c.id);
    const actual = outBy.get(c.id)?.[metric.key];
    return p?.rank != null && actual != null ? [{ label: c.label, predictedRank: p.rank, score: p.score, actual }] : [];
  });
  const audienceLabel = AUDIENCE_PRESETS.find((p) => p.id === test.audience?.preset)?.label ?? "Custom audience";
  const str = (v: number | null | undefined) => (v == null ? "" : String(v));

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{test.name}</h1>
          <StatusPill status={test.status} />
        </div>
        <p className="text-sm text-neutral-600">
          {brand?.name} · Goal: {GOAL_LABEL[test.goal]} · {audienceLabel}
          {test.audience?.description ? ` · ${test.audience.description}` : ""} · {items.length} creatives
          {test.personas?.length ? ` · ${test.personas.length} simulated viewers` : ""}
        </p>
        <RunControl testId={test.id} status={test.status} error={test.error} hasResults={preds.length > 0} />
      </header>

      {preds.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Predicted ranking</h2>
          {ranked.map((c) => {
            const p = predBy.get(c.id);
            if (!p) return null;
            return (
              <CreativeCard
                key={c.id}
                rank={p.rank}
                total={items.length}
                label={c.label}
                fileUrl={c.fileUrl}
                mediaType={c.mediaType}
                score={p.score}
                confidence={p.confidence}
                hookScore={p.hookScore}
                curve={p.attentionCurve ?? []}
                reasons={p.reasons ?? []}
                breakdown={p.breakdown}
                personaResults={p.personaResults ?? []}
                personas={test.personas ?? []}
              />
            );
          })}
        </section>
      )}

      {preds.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold">Prediction vs reality</h2>
            <p className="text-sm text-neutral-600">
              After the ads run (or for past ads you already have results for), enter the real numbers. Accuracy is judged on {metric.label}.
            </p>
          </div>
          <BacktestPanel metricLabel={metric.label} items={backtestItems} />
          <OutcomesForm
            testId={test.id}
            initial={ranked.map((c) => {
              const o = outBy.get(c.id);
              return { creativeId: c.id, label: c.label, hookRate: str(o?.hookRate), ctr: str(o?.ctr), roas: str(o?.roas), spend: str(o?.spend) };
            })}
          />
        </section>
      )}
    </div>
  );
}
