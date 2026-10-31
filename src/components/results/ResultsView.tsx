"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BarChart3, ChevronRight, Columns2, Loader2, Target, Trash2, Users } from "lucide-react";
import { Pill, cx } from "@/components/ui";
import { RunControl } from "@/components/RunControl";
import { TestStatus } from "@/components/TestStatus";
import { Overview } from "./Overview";
import { Compare } from "./Compare";
import { Viewers } from "./Viewers";
import { Reality } from "./Reality";
import { CreativeDrawer, Avatar } from "./CreativeDrawer";
import { Media } from "./Media";
import { GOAL_LABEL, type ResultItem, type ResultTest } from "./types";

const TABS = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "compare", label: "Compare", icon: Columns2 },
  { id: "viewers", label: "Viewers", icon: Users },
  { id: "reality", label: "Reality check", icon: Target },
] as const;

export function ResultsView({ test, items }: { test: ResultTest; items: ResultItem[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("overview");
  const [open, setOpen] = useState<string | null>(null);
  const hasResults = items.some((i) => i.score != null);
  const opened = items.find((i) => i.id === open);
  const realCount = items.filter((i) => i.outcome).length;

  return (
    <div className="space-y-8">
      <header className="space-y-4 animate-fade-up">
        <nav className="flex items-center gap-1.5 text-sm text-faint">
          <Link href="/app/tests" className="hover:text-fg">Tests</Link><ChevronRight className="size-3.5" />
          <Link href={`/app/tests?brand=${test.brandId}`} className="hover:text-fg">{test.brand}</Link>
        </nav>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-serif text-5xl leading-none tracking-tight">{test.name}</h1>
              <TestStatus status={test.status} />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Pill>{GOAL_LABEL[test.goal]}</Pill>
              <Pill>{test.audienceLabel}</Pill>
              <Pill>{items.length} creatives</Pill>
              {test.personas.length > 0 && <Pill>{test.personas.length} simulated viewers</Pill>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <RunControl testId={test.id} status={test.status} hasResults={hasResults} initialProgress={test.progress} />
            <DeleteTest testId={test.id} />
          </div>
        </div>
        {test.status === "failed" && test.error && (
          <p className="rounded-xl border border-bad/30 bg-bad/10 px-4 py-3 text-sm text-bad">The last run failed: {test.error}</p>
        )}
        {test.status === "ready" && test.error && (
          <p className="rounded-xl border border-warn/30 bg-warn/10 px-4 py-3 text-sm text-warn">{test.error}</p>
        )}
      </header>

      {test.status === "processing" && <Simulating test={test} items={items} />}

      {hasResults && test.status !== "processing" && (
        <>
          <div className="sticky top-14 z-20 -mx-4 border-b border-line bg-bg/85 px-4 backdrop-blur md:top-0 sm:-mx-8 sm:px-8">
            <div className="flex gap-1 overflow-x-auto scrollbar-thin">
              {TABS.map((t) => (
                <button key={t.id} onClick={() => setTab(t.id)}
                  className={cx("relative flex h-12 shrink-0 items-center gap-2 px-3 text-sm transition", tab === t.id ? "text-fg" : "text-muted hover:text-fg")}>
                  <t.icon className="size-4" />{t.label}
                  {t.id === "reality" && realCount > 0 && <span className="rounded-full bg-accent/15 px-1.5 text-[10px] text-accent">{realCount}</span>}
                  {tab === t.id && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-accent" />}
                </button>
              ))}
            </div>
          </div>
          <div key={tab} className="animate-fade-up">
            {tab === "overview" && <Overview items={items} onOpen={setOpen} />}
            {tab === "compare" && <Compare items={items} />}
            {tab === "viewers" && <Viewers personas={test.personas} items={items} />}
            {tab === "reality" && <Reality test={test} items={items} />}
          </div>
        </>
      )}

      {!hasResults && test.status !== "processing" && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {items.map((it) => (
            <div key={it.id} className="overflow-hidden rounded-xl border border-line bg-surface">
              <div className="aspect-[4/5] bg-black"><Media url={it.fileUrl} type={it.mediaType} controls={false} /></div>
              <p className="truncate px-2.5 py-2 text-xs text-muted">{it.label}</p>
            </div>
          ))}
        </div>
      )}

      {opened && <CreativeDrawer item={opened} total={items.filter((i) => i.score != null).length} personas={test.personas} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Simulating({ test, items }: { test: ResultTest; items: ResultItem[] }) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-line bg-surface p-6 sm:p-8">
      <div className="glow absolute inset-0" />
      <div className="relative">
        <p className="flex items-center gap-2 text-sm font-medium text-accent"><span className="size-2 animate-pulse-soft rounded-full bg-accent" />Simulation in progress</p>
        <h2 className="mt-2 font-serif text-4xl leading-tight tracking-tight">
          {test.personas.length ? `${test.personas.length} viewers are watching your ads` : "Assembling your viewer panel"}
        </h2>
        <p className="mt-1 text-sm text-muted">Every viewer watches every ad on their own, and each ad is scored more than once. You can leave this page; the work keeps going and the results will be waiting.</p>
        {test.progress.total > 0 && (
          <div className="mt-5 max-w-md">
            <div className="flex justify-between text-xs text-muted">
              <span>{test.progress.done} of {test.progress.total} steps</span>
              <span>{Math.round(((test.progress.done + test.progress.failed) / test.progress.total) * 100)}%</span>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-surface-3">
              <div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: `${((test.progress.done + test.progress.failed) / test.progress.total) * 100}%` }} />
            </div>
            {test.progress.failed > 0 && <p className="mt-1.5 text-xs text-warn">{test.progress.failed} steps failed after retries; results will use the rest.</p>}
          </div>
        )}

        {test.personas.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-3">
            {test.personas.map((p, i) => (
              <div key={p.id} className="flex animate-fade-up items-center gap-2 rounded-full border border-line bg-bg/60 py-1 pr-3 pl-1" style={{ animationDelay: `${i * 0.08}s` }}>
                <Avatar name={p.name} size={26} />
                <span className="text-xs"><span className="text-fg">{p.name.split(" ")[0]}</span> <span className="text-faint">{p.age} · {p.city}</span></span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-6">
          {items.map((it, i) => (
            <div key={it.id} className="relative overflow-hidden rounded-xl border border-line bg-black">
              <div className="aspect-[4/5] opacity-60"><Media url={it.fileUrl} type={it.mediaType} controls={false} /></div>
              <div className="absolute inset-x-0 h-12 bg-gradient-to-b from-transparent via-accent/30 to-transparent"
                style={{ animation: `scan 2.2s ${i * 0.2}s ease-in-out infinite` }} />
            </div>
          ))}
        </div>
      </div>
      <style>{`@keyframes scan { 0% { top: -20%; } 100% { top: 100%; } }`}</style>
    </section>
  );
}

function DeleteTest({ testId }: { testId: string }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  async function del() {
    setBusy(true);
    const res = await fetch(`/api/tests/${testId}`, { method: "DELETE" });
    if (res.ok) { router.push("/app/tests"); router.refresh(); } else setBusy(false);
  }
  if (!confirm) {
    return (
      <button onClick={() => setConfirm(true)} aria-label="Delete test" title="Delete test"
        className="grid size-9 place-items-center rounded-lg border border-line-strong bg-surface-2 text-muted transition hover:border-bad/40 hover:text-bad">
        <Trash2 className="size-4" />
      </button>
    );
  }
  return (
    <div className="flex items-center gap-2 rounded-lg border border-bad/30 bg-bad/10 px-2 py-1">
      <span className="text-xs text-bad">Delete test and its videos?</span>
      <button onClick={del} disabled={busy} className="rounded-md bg-bad px-2 py-1 text-xs font-semibold text-black disabled:opacity-60">
        {busy ? <Loader2 className="size-3 animate-spin" /> : "Delete"}
      </button>
      <button onClick={() => setConfirm(false)} className="px-1 text-xs text-muted hover:text-fg">Cancel</button>
    </div>
  );
}
