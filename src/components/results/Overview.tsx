"use client";

import { ArrowUpRight, Sparkles, Trophy } from "lucide-react";
import { Pill, ScoreRing, cx } from "@/components/ui";
import { AttentionChart } from "./AttentionChart";
import { Media } from "./Media";
import { RatesChart } from "./RatesChart";
import { pct, rangeText, secs, stats, tiedWith, verdict, type ResultItem } from "./types";

export function Overview({ items, onOpen }: { items: ResultItem[]; onOpen: (id: string) => void }) {
  const scored = items.filter((i) => i.score != null);
  const [win, runnerUp] = scored;
  if (!win) return null;
  const ws = stats(win);
  const margin = runnerUp ? Math.round((win.score ?? 0) - (runnerUp.score ?? 0)) : null;
  const ties = tiedWith(win, scored);
  const topStrength = win.reasons.find((r) => r.type === "strength")?.text;
  const hasVideo = scored.some((i) => i.mediaType === "video" && i.curve.length > 1);
  const max = Math.max(...scored.map((i) => i.scoreHi ?? i.score ?? 0), 1);

  return (
    <div className="space-y-6">
      {/* Winner hero */}
      <section className="relative overflow-hidden rounded-3xl border border-accent/25 bg-surface">
        <div className="glow absolute inset-0 opacity-80" />
        <div className="relative grid gap-6 p-5 sm:p-6 md:grid-cols-[240px_1fr]">
          <button onClick={() => onOpen(win.id)} className="group relative overflow-hidden rounded-2xl border border-line bg-black">
            <div className="aspect-[4/5]"><Media url={win.fileUrl} type={win.mediaType} controls={false} alt={win.label} /></div>
            <span className="absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
              <span className="rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-black">Open breakdown</span>
            </span>
          </button>
          <div className="flex min-w-0 flex-col">
            <div className="flex items-center gap-2 text-sm font-medium text-accent"><Trophy className="size-4" />Predicted winner</div>
            <h2 className="mt-2 font-serif text-4xl leading-none tracking-tight sm:text-5xl">{win.label}</h2>
            {ties.length > 0 ? (
              <p className="mt-1 text-sm text-warn">
                Too close to call with {ties.map((t) => `#${t.rank} ${t.label}`).join(", ")}: their score ranges overlap. Run them head to head with a small budget.
              </p>
            ) : margin != null && (
              <p className="mt-1 text-sm text-muted">
                Clearly ahead of #{runnerUp.rank} <span className="text-fg">{runnerUp.label}</span> by <span className="font-semibold text-accent">{margin} pts</span>, and their ranges don&apos;t overlap.
              </p>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-4">
              <div className="text-center"><ScoreRing value={win.score ?? 0} size={84} stroke={7} />{rangeText(win) && <p className="mt-1 text-[11px] text-faint">range {rangeText(win)}</p>}</div>
              <Big k="Hook (3s)" v={`${win.hookScore ?? 0}%`} />
              <Big k={win.mediaType === "video" ? "Avg watch" : "Stop rate"} v={win.mediaType === "video" ? secs(ws.avgWatch) : pct(ws.stopRate)} />
              <Big k="Click intent" v={pct(ws.click)} />
              <Big k="Rubric" v={win.rubricScore != null ? `${Math.round(win.rubricScore)}/100` : "–"} />
            </div>
            {topStrength && (
              <p className="mt-5 flex gap-2 rounded-xl bg-bg/60 p-3 text-sm text-muted"><Sparkles className="mt-0.5 size-4 shrink-0 text-accent" />{topStrength}</p>
            )}
            <button onClick={() => onOpen(win.id)} className="mt-auto flex items-center gap-1 self-start pt-4 text-sm font-medium text-fg hover:text-accent">
              See the full breakdown <ArrowUpRight className="size-4" />
            </button>
          </div>
        </div>
      </section>

      <div className={cx("grid gap-6", hasVideo && "lg:grid-cols-[1.4fr_1fr]")}>
        {hasVideo && (
          <section className="rounded-3xl border border-line bg-surface p-5 sm:p-6">
            <h3 className="font-semibold">Attention race</h3>
            <p className="mb-4 text-sm text-muted">Share of simulated viewers still watching, second by second.</p>
            <AttentionChart items={scored.filter((i) => i.mediaType === "video")} />
          </section>
        )}

        {/* Leaderboard */}
        <section className="rounded-3xl border border-line bg-surface p-2 sm:p-3">
          <div className="flex items-center justify-between px-3 pt-3 pb-2">
            <h3 className="font-semibold">Leaderboard</h3>
            <span className="text-xs text-faint">Click a creative for details</span>
          </div>
          <ul>
            {scored.map((it, i) => {
              const v = verdict(it.rank, scored.length);
              return (
                <li key={it.id} className="animate-fade-up" style={{ animationDelay: `${i * 0.04}s` }}>
                  <button onClick={() => onOpen(it.id)} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-surface-2">
                    <span className={cx("w-6 font-mono text-sm", i === 0 ? "text-accent" : "text-faint")}>{it.rank}</span>
                    <div className="size-11 shrink-0 overflow-hidden rounded-lg bg-black"><Media url={it.fileUrl} type={it.mediaType} controls={false} /></div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium">{it.label}</p>
                      </div>
                      <div className="relative mt-1.5 h-1.5 rounded-full bg-surface-3">
                        {it.scoreLo != null && it.scoreHi != null && (
                          <div className="absolute inset-y-0 rounded-full bg-fg/10" style={{ left: `${(it.scoreLo / max) * 100}%`, width: `${Math.max(1, ((it.scoreHi - it.scoreLo) / max) * 100)}%` }} />
                        )}
                        <div className={cx("relative h-full rounded-full transition-all duration-700", i === 0 ? "bg-accent" : "bg-fg/35")} style={{ width: `${((it.score ?? 0) / max) * 100}%` }} />
                      </div>
                    </div>
                    <span className="w-16 text-right">
                      <span className="block font-semibold tabular-nums">{Math.round(it.score ?? 0)}</span>
                      {rangeText(it) && <span className="block text-[10px] tabular-nums text-faint">{rangeText(it)}</span>}
                    </span>
                    {tiedWith(it, scored).length > 0 && <span className="hidden sm:inline"><Pill tone="warn">tie</Pill></span>}
                    <span className="hidden w-24 justify-end sm:flex"><Pill tone={v.tone === "neutral" ? "neutral" : v.tone}>{v.label}</Pill></span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {scored.some((i) => i.rates) && (
        <section className="rounded-3xl border border-line bg-surface p-5 sm:p-6">
          <h3 className="font-semibold">Predicted rates</h3>
          <p className="mb-4 text-sm text-muted">Hook, click and purchase rate for each creative, with the range we&apos;re confident in.</p>
          <RatesChart items={scored} />
        </section>
      )}
    </div>
  );
}

function Big({ k, v }: { k: string; v: string }) {
  return <div><p className="text-xs text-faint">{k}</p><p className="mt-0.5 text-2xl font-semibold tabular-nums">{v}</p></div>;
}
