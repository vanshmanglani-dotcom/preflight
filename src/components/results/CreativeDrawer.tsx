"use client";

import { useEffect, useRef } from "react";
import { CheckCircle2, Clock, Languages, Play, Type, X, AlertTriangle, Eye } from "lucide-react";
import { Pill, ScoreRing } from "@/components/ui";
import type { Persona } from "@/db/schema";
import { AttentionChart } from "./AttentionChart";
import { Media } from "./Media";
import { RubricBreakdown } from "./RubricBreakdown";
import { pct, rangeText, secs, stats, verdict, type ResultItem } from "./types";

export function CreativeDrawer({ item, total, personas, onClose }: { item: ResultItem; total: number; personas: Persona[]; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [onClose]);

  const seek = (t: number) => { if (video.current) { video.current.currentTime = t; video.current.play().catch(() => {}); } };
  const s = stats(item);
  const v = verdict(item.rank, total);
  const strengths = item.reasons.filter((r) => r.type === "strength");
  const issues = item.reasons.filter((r) => r.type === "issue").sort((a, b) => (a.atSec ?? 99) - (b.atSec ?? 99));
  const byId = new Map(personas.map((p) => [p.id, p]));
  const b = item.breakdown;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-5xl flex-col border-l border-line-strong bg-bg shadow-2xl" style={{ animation: "fade-up .35s cubic-bezier(.22,1,.36,1)" }}>
        <header className="flex items-center gap-4 border-b border-line px-6 py-4">
          <span className="font-mono text-sm text-muted">#{item.rank}</span>
          <h2 className="min-w-0 flex-1 truncate text-lg font-semibold">{item.label}</h2>
          <Pill tone={v.tone === "neutral" ? "neutral" : v.tone}>{v.label}</Pill>
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-fg" aria-label="Close"><X className="size-5" /></button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
          <div className="grid gap-6 p-6 lg:grid-cols-[300px_1fr]">
            <div className="space-y-4">
              <div className="overflow-hidden rounded-2xl border border-line bg-black">
                <div className="aspect-[9/16] max-h-[60vh]"><Media ref={video} url={item.fileUrl} type={item.mediaType} alt={item.label} /></div>
              </div>
              {b && (
                <dl className="space-y-2.5 rounded-2xl border border-line bg-surface p-4 text-sm">
                  <Row icon={<Clock className="size-3.5" />} k="Length" v={item.mediaType === "video" ? secs(b.durationSec) : "Static"} />
                  <Row icon={<Eye className="size-3.5" />} k="Product appears" v={b.productFirstSeenSec == null ? "Never shown" : `at ${secs(b.productFirstSeenSec)}`} />
                  <Row icon={<Languages className="size-3.5" />} k="Language" v={b.language} />
                  <Row icon={<Type className="size-3.5" />} k="On-screen text" v={b.onScreenText || "None"} />
                </dl>
              )}
            </div>

            <div className="min-w-0 space-y-6">
              <div className="flex flex-wrap items-center gap-6 rounded-2xl border border-line bg-surface p-5">
                <div className="text-center"><ScoreRing value={item.score ?? 0} size={76} stroke={6} />{rangeText(item) && <p className="mt-1 text-[11px] text-faint">range {rangeText(item)}</p>}</div>
                <Metric k="Hook (3s)" v={item.hookScore != null ? `${item.hookScore}%` : "–"} />
                <Metric k={item.mediaType === "video" ? "Avg watch" : "Stop rate"} v={item.mediaType === "video" ? secs(s.avgWatch) : pct(s.stopRate)} />
                <Metric k="Click intent" v={pct(s.click)} />
                <Metric k="Viewers" v={item.viewerScore != null ? `${Math.round(item.viewerScore)}/100` : "–"} />
                <Metric k="Rubric" v={item.rubricScore != null ? `${Math.round(item.rubricScore)}/100` : "–"} />
              </div>

              {b && <p className="text-[15px] leading-relaxed text-muted"><span className="text-fg">{b.summary}</span> {b.hook && <>The hook: {b.hook}</>}</p>}

              {item.mediaType === "video" && item.curve.length > 1 && (
                <section className="rounded-2xl border border-line bg-surface p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-semibold">Drop-off timeline</h3>
                    <span className="text-xs text-faint">Red dots mark problems. Click one to jump there.</span>
                  </div>
                  <AttentionChart items={[item]} height={200}
                    markers={issues.filter((i) => i.atSec != null).map((i) => ({ atSec: i.atSec!, text: i.text }))} onSeek={seek} />
                </section>
              )}

              <RubricBreakdown rows={item.rubric} score={item.rubricScore} />

              <section className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-line bg-surface p-5">
                  <h3 className="mb-3 flex items-center gap-2 font-semibold"><CheckCircle2 className="size-4 text-good" />What&apos;s working</h3>
                  <ul className="space-y-2.5 text-sm text-muted">
                    {strengths.length ? strengths.map((r, i) => <li key={i} className="flex gap-2"><span className="mt-2 size-1 shrink-0 rounded-full bg-good" />{r.text}</li>)
                      : <li className="text-faint">Nothing stood out.</li>}
                  </ul>
                </div>
                <div className="rounded-2xl border border-line bg-surface p-5">
                  <h3 className="mb-3 flex items-center gap-2 font-semibold"><AlertTriangle className="size-4 text-bad" />What to fix</h3>
                  <ul className="space-y-3 text-sm">
                    {issues.length ? issues.map((r, i) => (
                      <li key={i}>
                        <div className="flex gap-2">
                          {r.atSec != null && item.mediaType === "video" ? (
                            <button onClick={() => seek(r.atSec!)} className="flex h-5 shrink-0 items-center gap-1 rounded bg-bad/15 px-1.5 font-mono text-[11px] text-bad hover:bg-bad/25">
                              <Play className="size-2.5" />{r.atSec}s
                            </button>
                          ) : null}
                          <span className="text-fg">{r.text}</span>
                        </div>
                        {r.fix && <p className="mt-1 pl-0 text-muted">→ {r.fix}</p>}
                      </li>
                    )) : <li className="text-faint">No major issues found.</li>}
                  </ul>
                </div>
              </section>

              <section className="rounded-2xl border border-line bg-surface p-5">
                <h3 className="mb-4 font-semibold">How each viewer reacted</h3>
                <ul className="grid gap-3 md:grid-cols-2">
                  {item.personaResults.map((r) => {
                    const p = byId.get(r.personaId);
                    return (
                      <li key={r.personaId} className="rounded-xl bg-surface-2 p-4">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={p?.name ?? r.personaId} />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{p ? `${p.name}, ${p.age}` : r.personaId}</p>
                            <p className="truncate text-xs text-faint">{p?.city}</p>
                          </div>
                          <span className="ml-auto shrink-0">
                            {r.stopsScrolling
                              ? <Pill tone="good">{item.mediaType === "video" ? `watched ${secs(r.watchedUntilSec)}` : "stopped"}</Pill>
                              : <Pill tone="bad">scrolled past</Pill>}
                          </span>
                        </div>
                        <p className="mt-3 text-sm italic text-muted">&ldquo;{r.reaction}&rdquo;</p>
                        {r.dropOffReason && <p className="mt-2 text-xs text-faint">Lost them: {r.dropOffReason}</p>}
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

function Row({ icon, k, v }: { icon: React.ReactNode; k: string; v: string }) {
  return (
    <div className="flex gap-3">
      <dt className="flex w-32 shrink-0 items-center gap-2 text-faint">{icon}{k}</dt>
      <dd className="min-w-0 text-fg">{v}</dd>
    </div>
  );
}
function Metric({ k, v }: { k: string; v: string }) {
  return <div><p className="text-xs text-faint">{k}</p><p className="mt-0.5 text-xl font-semibold tabular-nums">{v}</p></div>;
}

const AV = ["from-accent to-teal-400", "from-indigo-400 to-violet-500", "from-orange-300 to-rose-400", "from-cyan-300 to-sky-500", "from-pink-300 to-fuchsia-500", "from-amber-200 to-yellow-500"];
export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const h = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br ${AV[h % AV.length]} font-semibold text-black/80`}
      style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
    </span>
  );
}
