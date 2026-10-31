"use client";

import { useState } from "react";
import type { ResultItem } from "./types";

const PALETTE = ["var(--color-accent)", "#8b9bff", "#ff9f6b", "#5ee3d6", "#f472b6", "#facc15", "#a78bfa", "#94a3b8"];
export const seriesColor = (i: number) => PALETTE[i % PALETTE.length];

/** Retention curves for several creatives on one chart: who keeps viewers longest. */
export function AttentionChart({ items, height = 260, markers, onSeek }: {
  items: ResultItem[];
  height?: number;
  markers?: { atSec: number; text: string }[];
  onSeek?: (sec: number) => void;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  const series = items.filter((i) => i.curve.length > 1);
  if (!series.length) return null;

  const W = 720, H = height, L = 40, R = 16, T = 16, B = 28;
  const maxT = Math.max(...series.map((s) => s.curve[s.curve.length - 1].t), 3);
  const x = (t: number) => L + (t / maxT) * (W - L - R);
  const y = (r: number) => T + (1 - r) * (H - T - B);
  const ticks = Array.from({ length: Math.min(maxT, 10) + 1 }, (_, k) => Math.round((k * maxT) / Math.min(maxT, 10)));

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full select-none" role="img" aria-label="Share of simulated viewers still watching, by second"
        onMouseMove={(e) => {
          const box = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const t = Math.round((((e.clientX - box.left) / box.width) * W - L) / (W - L - R) * maxT);
          setCursor(t >= 0 && t <= maxT ? t : null);
        }}
        onMouseLeave={() => setCursor(null)}>
        <defs>
          <linearGradient id="win-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.25" />
            <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((r) => (
          <g key={r}>
            <line x1={L} x2={W - R} y1={y(r)} y2={y(r)} stroke="rgb(255 255 255 / 0.06)" />
            <text x={L - 8} y={y(r) + 4} textAnchor="end" fontSize="10" fill="var(--color-faint)">{Math.round(r * 100)}%</text>
          </g>
        ))}
        {ticks.map((t) => <text key={t} x={x(t)} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--color-faint)">{t}s</text>)}
        {maxT >= 3 && (
          <g>
            <line x1={x(3)} x2={x(3)} y1={T} y2={H - B} stroke="rgb(255 255 255 / 0.12)" strokeDasharray="3 4" />
            <text x={x(3) + 4} y={T + 10} fontSize="10" fill="var(--color-faint)">3s hook</text>
          </g>
        )}
        {series.map((s, i) => {
          const d = s.curve.map((p, k) => `${k ? "L" : "M"}${x(p.t).toFixed(1)} ${y(p.retention).toFixed(1)}`).join(" ");
          const isWin = i === 0;
          const dim = hover && hover !== s.id;
          return (
            <g key={s.id} style={{ opacity: dim ? 0.15 : 1, transition: "opacity .2s" }}>
              {isWin && series.length > 0 && <path d={`${d} L${x(s.curve[s.curve.length - 1].t)} ${y(0)} L${x(0)} ${y(0)} Z`} fill="url(#win-fill)" />}
              <path d={d} fill="none" stroke={seriesColor(i)} strokeWidth={isWin || hover === s.id ? 2.5 : 1.5} pathLength={1}
                strokeDasharray="1" className="animate-draw" style={{ animationDelay: `${i * 0.12}s` }} strokeLinejoin="round" />
            </g>
          );
        })}
        {markers?.map((m, k) => {
          const s = series[0];
          const pt = s.curve.find((p) => p.t >= m.atSec) ?? s.curve[s.curve.length - 1];
          return (
            <g key={k} className="cursor-pointer" onClick={() => onSeek?.(m.atSec)}>
              <circle cx={x(m.atSec)} cy={y(pt.retention)} r="9" fill="var(--color-bad)" fillOpacity="0.15" />
              <circle cx={x(m.atSec)} cy={y(pt.retention)} r="4.5" fill="var(--color-bad)" stroke="var(--color-bg)" strokeWidth="2" />
              <title>{`${m.atSec}s: ${m.text}`}</title>
            </g>
          );
        })}
        {cursor != null && (
          <g pointerEvents="none">
            <line x1={x(cursor)} x2={x(cursor)} y1={T} y2={H - B} stroke="rgb(255 255 255 / 0.25)" />
            {series.map((s, i) => {
              const p = s.curve.find((q) => q.t === cursor);
              return p ? <circle key={s.id} cx={x(cursor)} cy={y(p.retention)} r="3.5" fill={seriesColor(i)} stroke="var(--color-bg)" strokeWidth="1.5" /> : null;
            })}
          </g>
        )}
      </svg>
      {series.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
          {series.map((s, i) => {
            const p = cursor != null ? s.curve.find((q) => q.t === cursor) : null;
            return (
              <button key={s.id} onMouseEnter={() => setHover(s.id)} onMouseLeave={() => setHover(null)}
                className="flex items-center gap-2 text-xs text-muted transition hover:text-fg">
                <span className="h-0.5 w-4 rounded" style={{ background: seriesColor(i) }} />
                <span className="max-w-40 truncate">#{s.rank} {s.label}</span>
                {p && <span className="tabular-nums text-fg">{Math.round(p.retention * 100)}%</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
