import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { requireViewer } from "@/lib/auth";
import { loadJudgementFor } from "@/lib/judge";
import { Card, Pill, ScoreRing, cx } from "@/components/ui";
import { JudgeLive } from "@/components/judge/JudgeLive";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ad judgement · Preflight" };

const VERDICT_TONE = { "Scale it": "good", "Worth testing": "accent", "Needs work": "warn", "Kill it": "bad" } as const;
const NEGATIVE = new Set(["confusion", "boredom", "irritation", "skepticism", "anxiety", "cringe"]);
const DIMENSIONS = [
  ["hook", "Hook"], ["clarity", "Clarity"], ["emotionalPull", "Emotional pull"], ["desire", "Desire"],
  ["trust", "Trust"], ["brandRecall", "Brand recall"], ["callToAction", "Call to action"],
] as const;
const at = (s: number | null | undefined) => (s == null ? "" : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`);

export default async function JudgePage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer();
  const { id } = await params;
  const j = await loadJudgementFor(id, viewer);
  if (!j) notFound();
  const r = j.result;
  const adLibraryUrl = j.adLibraryId ? `https://www.facebook.com/ads/library/?id=${j.adLibraryId}` : null;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">{j.source === "library" ? "Library ad" : "Judged from your browser"}{j.brand ? ` · ${j.brand}` : ""}</p>
          <h1 className="mt-1 font-serif text-5xl leading-none tracking-tight">The <span className="italic">verdict</span></h1>
        </div>
        {adLibraryUrl && (
          <a href={adLibraryUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
            Open in Ad Library <ExternalLink className="size-3.5" />
          </a>
        )}
      </header>

      <JudgeLive status={j.status} />
      {j.status === "failed" && (
        <p className="rounded-2xl border border-bad/30 bg-bad/10 px-5 py-4 text-sm text-bad">Couldn&apos;t judge this ad: {j.error ?? "unknown error"}. Try the extension on it again.</p>
      )}

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <Card className="overflow-hidden self-start">
          <div className="aspect-[4/5] bg-black">
            {j.mediaType === "video"
              ? <video src={j.mediaUrl} controls playsInline preload="metadata" className="size-full object-contain" />
              // eslint-disable-next-line @next/next/no-img-element
              : <img src={j.mediaUrl} alt="The judged ad" className="size-full object-contain" />}
          </div>
        </Card>

        {r ? (
          <div className="space-y-6">
            <Card className="flex flex-wrap items-center gap-6 p-6">
              <ScoreRing value={r.overall} size={96} stroke={7} tone={r.overall >= 65 ? "good" : r.overall >= 40 ? "warn" : "bad"} />
              <div className="min-w-0 flex-1 space-y-2">
                <Pill tone={VERDICT_TONE[r.verdict] ?? "neutral"} className="text-xs">{r.verdict}</Pill>
                <p className="font-serif text-3xl leading-tight">{r.oneLiner}</p>
              </div>
            </Card>

            <Card className="space-y-4 p-6">
              <h2 className="text-sm font-medium text-muted">First, how it felt</h2>
              <blockquote className="border-l-2 border-accent pl-4 text-lg italic leading-relaxed">&ldquo;{r.firstImpression.innerVoice}&rdquo;</blockquote>
              <p className="text-sm text-muted">
                {r.firstImpression.stopsScrolling ? `Stops scrolling at ${at(r.firstImpression.atSecond) || "0:00"}.` : `Scrolls past at ${at(r.firstImpression.atSecond) || "0:00"}.`}
              </p>
              <ul className="space-y-2.5">
                {r.emotions.map((e, i) => (
                  <li key={i} className="grid grid-cols-[56px_110px_1fr] items-center gap-3 text-sm">
                    <span className="font-mono text-xs text-faint">{at(e.atSec)}</span>
                    <span className={cx("capitalize", NEGATIVE.has(e.emotion) ? "text-warn" : "text-accent")}>{e.emotion}</span>
                    <span className="min-w-0">
                      <span className="block h-1.5 rounded-full bg-surface-3">
                        <span className={cx("block h-1.5 rounded-full", NEGATIVE.has(e.emotion) ? "bg-warn" : "bg-accent")} style={{ width: `${e.intensity * 10}%` }} />
                      </span>
                      <span className="mt-1 block text-xs text-muted">{e.trigger}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-sm"><span className="text-muted">Left me feeling:</span> {r.feltOverall}</p>
            </Card>

            <Card className="space-y-3 p-6">
              <h2 className="text-sm font-medium text-muted">Then, the scores</h2>
              {DIMENSIONS.map(([k, label]) => (
                <div key={k} className="grid grid-cols-[120px_1fr_28px] items-center gap-3 text-sm">
                  <span className="text-muted">{label}</span>
                  <span className="h-2 rounded-full bg-surface-3"><span className="block h-2 rounded-full bg-fg/80" style={{ width: `${r.scores[k] * 10}%` }} /></span>
                  <span className="text-right tabular-nums">{r.scores[k]}</span>
                </div>
              ))}
            </Card>

            <div className="grid gap-6 md:grid-cols-2">
              <Card className="space-y-2 p-6">
                <h2 className="text-sm font-medium text-muted">What works</h2>
                <ul className="space-y-2 text-sm">{r.strengths.map((s, i) => <li key={i} className="flex gap-2"><span className="text-good">+</span>{s}</li>)}</ul>
              </Card>
              <Card className="space-y-2 p-6">
                <h2 className="text-sm font-medium text-muted">Fix first</h2>
                <ol className="space-y-3 text-sm">
                  {r.fixes.map((f, i) => (
                    <li key={i}>
                      <p>{f.atSec != null && <span className="mr-1.5 font-mono text-xs text-faint">{at(f.atSec)}</span>}{f.problem}</p>
                      <p className="mt-0.5 text-muted">→ {f.fix}</p>
                    </li>
                  ))}
                </ol>
              </Card>
            </div>
            <p className="text-sm text-muted"><span className="text-fg">Best for:</span> {r.bestFor}</p>
            <p className="text-xs text-faint">This is an AI read of how people are likely to react, not a guarantee. <Link href="/app/judge" className="underline underline-offset-2">All your judgements</Link></p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
