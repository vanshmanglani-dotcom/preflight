import { notFound } from "next/navigation";
import { requireViewer } from "@/lib/auth";
import { getTestBundle } from "@/lib/queries";
import { AUDIENCE_PRESETS } from "@/lib/audiences";
import { ResultsView } from "@/components/results/ResultsView";
import type { ResultItem, ResultTest } from "@/components/results/types";

export const dynamic = "force-dynamic";

export default async function TestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await requireViewer();
  const bundle = await getTestBundle(id, viewer.workspace.id);
  if (!bundle) notFound();
  const { test, brand, items, progress } = bundle;

  const t: ResultTest = {
    id: test.id, name: test.name, status: test.status, error: test.error, goal: test.goal,
    brand: brand.name, brandId: brand.id,
    audienceLabel: AUDIENCE_PRESETS.find((p) => p.id === test.audience?.preset)?.label ?? "Custom audience",
    audienceDescription: test.audience?.description ?? null,
    personas: test.personas ?? [],
    methodVersion: test.methodVersion,
    progress,
  };
  const its: ResultItem[] = items.map(({ creative: c, prediction: p, outcome: o }) => ({
    id: c.id, label: c.label, fileUrl: c.fileUrl, mediaType: c.mediaType,
    rank: p?.rank ?? null, score: p?.score ?? null, confidence: p?.confidence ?? null,
    scoreLo: p?.scoreLo ?? null, scoreHi: p?.scoreHi ?? null, tieGroup: p?.tieGroup ?? null,
    viewerScore: p?.viewerScore ?? null, rubricScore: p?.rubricScore ?? null, rates: p?.rates ?? null, rubric: p?.rubric ?? [], hookScore: p?.hookScore ?? null,
    curve: p?.attentionCurve ?? [], reasons: p?.reasons ?? [], breakdown: p?.breakdown ?? null, personaResults: p?.personaResults ?? [],
    outcome: o ? { hookRate: o.hookRate, ctr: o.ctr, roas: o.roas, spend: o.spend } : null,
  }));
  return <ResultsView test={t} items={its} />;
}
