"use client";

import { useState } from "react";
import type { Persona } from "@/db/schema";
import { cx } from "@/components/ui";
import { Avatar } from "./CreativeDrawer";
import { secs, type ResultItem } from "./types";

/** The simulated panel: who they are, and how each one reacted to every creative. */
export function Viewers({ personas, items }: { personas: Persona[]; items: ResultItem[] }) {
  const scored = items.filter((i) => i.score != null);
  const [focus, setFocus] = useState<string | null>(personas[0]?.id ?? null);
  if (!personas.length) return <p className="text-muted">The viewer panel appears once the first prediction runs.</p>;

  const cell = (p: Persona, it: ResultItem) => it.personaResults.find((r) => r.personaId === p.id);
  const strength = (p: Persona, it: ResultItem) => {
    const r = cell(p, it);
    if (!r || !r.stopsScrolling) return 0;
    const d = it.breakdown?.durationSec ?? 0;
    return d > 0 ? Math.min(1, r.watchedUntilSec / d) : 1;
  };
  const fp = personas.find((p) => p.id === focus);

  return (
    <div className="space-y-6">
      <section className="max-h-[680px] overflow-auto rounded-3xl border border-line bg-surface p-5 scrollbar-thin">
        <div className="mb-4">
          <h3 className="font-semibold">Who stopped for what <span className="font-normal text-muted">· {personas.length} viewers</span></h3>
          <p className="text-sm text-muted">Each cell is one viewer meeting one creative. Brighter means they watched longer.</p>
        </div>
        <table className="w-full border-separate border-spacing-1 text-sm">
          <thead>
            <tr>
              <th className="w-56" />
              {scored.map((it) => (
                <th key={it.id} className="px-1 pb-2 text-left align-bottom text-xs font-normal text-muted">
                  <span className="font-mono text-faint">#{it.rank}</span> <span className="line-clamp-2 max-w-28">{it.label}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {personas.map((p) => (
              <tr key={p.id} className={cx("cursor-pointer", focus === p.id && "[&_td:first-child]:text-fg")} onClick={() => setFocus(p.id)}>
                <td className="pr-3 text-muted">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={p.name} size={26} />
                    <span className="truncate">{p.name}, {p.age}</span>
                  </div>
                </td>
                {scored.map((it) => {
                  const r = cell(p, it), s = strength(p, it);
                  return (
                    <td key={it.id} title={r ? (r.stopsScrolling ? `Watched ${secs(r.watchedUntilSec)}` : "Scrolled past") : ""}
                      className={cx("h-10 min-w-16 rounded-lg text-center text-[11px] tabular-nums transition", focus === p.id && "ring-1 ring-line-strong")}
                      style={{ background: s ? `rgb(92 255 157 / ${0.08 + s * 0.62})` : "var(--color-surface-2)", color: s > 0.5 ? "var(--color-accent-ink)" : "var(--color-muted)" }}>
                      {r ? (r.stopsScrolling ? (it.mediaType === "video" ? secs(r.watchedUntilSec) : "✓") : "skip") : "–"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {fp && (
        <section className="grid gap-6 rounded-3xl border border-line bg-surface p-5 lg:grid-cols-[280px_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <Avatar name={fp.name} size={48} />
              <div>
                <p className="font-semibold">{fp.name}, {fp.age}</p>
                <p className="text-sm text-muted">{fp.city} · {fp.language}</p>
              </div>
            </div>
            <p className="mt-4 text-sm text-muted">{fp.description}</p>
            <p className="mt-3 text-sm text-faint"><span className="text-muted">Scrolling habits:</span> {fp.scrollHabits}</p>
          </div>
          <ul className="space-y-3">
            {scored.map((it) => {
              const r = cell(fp, it);
              if (!r) return null;
              return (
                <li key={it.id} className="rounded-xl bg-surface-2 p-4">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="truncate text-muted"><span className="font-mono text-faint">#{it.rank}</span> {it.label}</span>
                    <span className={r.stopsScrolling ? "text-good" : "text-bad"}>{r.stopsScrolling ? (it.mediaType === "video" ? `watched ${secs(r.watchedUntilSec)}` : "stopped") : "scrolled past"}</span>
                  </div>
                  <p className="mt-2 text-sm italic">&ldquo;{r.reaction}&rdquo;</p>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
