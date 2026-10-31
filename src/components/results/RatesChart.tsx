"use client";

import type { Range } from "@/db/schema";
import type { ResultItem } from "./types";

const METRICS = [
  { key: "hook", label: "Hook rate", hint: "still watching at 3s" },
  { key: "ctr", label: "Click rate", hint: "estimated CTR" },
  { key: "purchase", label: "Purchase rate", hint: "estimated" },
] as const;

const fmt = (v: number) => (v < 1 ? v.toFixed(2) : v < 10 ? v.toFixed(1) : String(Math.round(v)));

/** Predicted hook / click / purchase rate per creative, each a middle value with its range. */
export function RatesChart({ items }: { items: ResultItem[] }) {
  const rows = items.filter((i) => i.rates);
  if (!rows.length) return null;
  const W = 760, left = 150, gap = 26, pw = (W - left - 24 - gap * 2) / 3, y0 = 58, rh = 34;
  const H = y0 + rows.length * rh + 16;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Predicted hook, click and purchase rates with ranges">
        {rows.map((it, i) => (
          <text key={it.id} x="0" y={y0 + i * rh + 4} fontSize="12" fill={i === 0 ? "var(--color-fg)" : "var(--color-muted)"}>
            {`#${it.rank} ${it.label.length > 18 ? it.label.slice(0, 17) + "…" : it.label}`}
          </text>
        ))}
        {METRICS.map((m, k) => {
          const x0 = left + k * (pw + gap);
          const vals = rows.map((r) => r.rates![m.key] as Range);
          const max = Math.max(...vals.map((v) => v.hi), 0.0001) * 1.15;
          const x = (v: number) => x0 + (v / max) * pw;
          return (
            <g key={m.key}>
              <text x={x0} y="18" fontSize="12" fontWeight="600" fill="var(--color-fg)">{m.label}</text>
              <text x={x0} y="34" fontSize="10.5" fill="var(--color-faint)">{m.hint}, %</text>
              <line x1={x0} x2={x0} y1="44" y2={H - 10} stroke="rgb(255 255 255 / 0.12)" />
              {vals.map((v, i) => {
                const y = y0 + i * rh, c = i === 0 ? "var(--color-accent)" : "rgb(242 242 244 / 0.45)";
                return (
                  <g key={i}>
                    <line x1={x(v.lo)} x2={x(v.hi)} y1={y} y2={y} stroke={c} strokeWidth="2" strokeLinecap="round"><title>{`${rows.at(i)!.label}: ${fmt(v.mid)}% (range ${fmt(v.lo)}–${fmt(v.hi)}%)`}</title></line>
                    <circle cx={x(v.mid)} cy={y} r="4.5" fill={c} />
                    <text x={x(v.hi) + 6} y={y + 4} fontSize="10.5" fill="var(--color-muted)">{fmt(v.mid)}</text>
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
      <p className="mt-2 text-xs text-faint">Raw estimates from simulated viewers. Dot = middle value, line = likely range. Real results in the Reality check calibrate these.</p>
    </div>
  );
}
