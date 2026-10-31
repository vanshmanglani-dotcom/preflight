"use client";

import { useEffect, useRef, useState } from "react";

export type ScopeMode = "sine" | "pulse" | "decay" | "winner";

/** Round oscilloscope with a glowing phosphor trace. The trace changes with `mode`. */
export function Scope({ mode = "sine", label, className = "" }: { mode?: ScopeMode; label?: string; className?: string }) {
  const [t, setT] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    const start = performance.now();
    const loop = (now: number) => { setT((now - start) / 1000); raf.current = requestAnimationFrame(loop); };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, []);

  const L = 22, R = 178, N = 90;
  const xs = Array.from({ length: N + 1 }, (_, i) => L + ((R - L) * i) / N);
  const path = (f: (u: number) => number, until = 1) =>
    xs.filter((_, i) => i / N <= until).map((x, i) => `${i ? "L" : "M"}${x.toFixed(1)} ${f((x - L) / (R - L)).toFixed(1)}`).join(" ");

  const traces: { d: string; strong?: boolean }[] = [];
  if (mode === "sine") {
    traces.push({ d: path((u) => 100 + 38 * Math.sin(u * 12 + t * 2.2) * (0.75 + 0.25 * Math.sin(t * 0.7))), strong: true });
  } else if (mode === "pulse") {
    const beat = (u: number) => { const p = ((u * 3 - t * 0.9) % 1 + 1) % 1; return p > 0.45 && p < 0.55 ? -Math.sin(((p - 0.45) / 0.1) * Math.PI) * 55 : p > 0.56 && p < 0.6 ? 14 : 0; };
    traces.push({ d: path((u) => 100 + beat(u)), strong: true });
  } else if (mode === "decay") {
    const sweep = (t * 0.45) % 1.25;
    [3.2, 5.5, 9, 14].forEach((k, i) => traces.push({ d: path((u) => 52 + 100 * (1 - Math.exp(-k * u)) - i * 0, Math.min(1, sweep)), strong: i === 0 }));
  } else {
    traces.push({ d: path((u) => 52 + 92 * (1 - Math.exp(-2.6 * u))), strong: true });
  }
  const hook = L + (R - L) * 0.2;

  return (
    <div className={`relative aspect-square ${className}`}>
      <div className="plastic-dark absolute inset-0 rounded-[22%] shadow-[0_30px_60px_-15px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.08)]" />
      {[["8%", "8%"], ["8%", "86%"], ["86%", "8%"], ["86%", "86%"]].map(([x, y], i) => (
        <span key={i} className="absolute size-[5%] rounded-full bg-gradient-to-b from-[#4a4d4c] to-[#151716] shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]" style={{ left: x, top: y }} />
      ))}
      <div className="absolute inset-[11%] rounded-full bg-black p-[4%] shadow-[inset_0_0_0_3px_#000,0_0_0_6px_#202322]">
        <div className="screen-glass relative size-full overflow-hidden rounded-full bg-[radial-gradient(circle,#123222,#06140d_70%)]">
          <svg viewBox="0 0 200 200" className="absolute inset-0 size-full">
            <defs>
              <filter id="phos" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            </defs>
            {Array.from({ length: 9 }, (_, i) => 20 + i * 20).map((v) => (
              <g key={v} stroke="rgb(92 255 157 / 0.10)" strokeWidth="0.6"><line x1={v} x2={v} y1="0" y2="200" /><line y1={v} y2={v} x1="0" x2="200" /></g>
            ))}
            {(mode === "winner" || mode === "decay") && <line x1={hook} x2={hook} y1="30" y2="170" stroke="rgb(92 255 157 / 0.35)" strokeDasharray="3 4" />}
            <g filter="url(#phos)" fill="none" strokeLinecap="round" strokeLinejoin="round">
              {traces.map((tr, i) => <path key={i} d={tr.d} stroke="var(--color-phosphor)" strokeWidth={tr.strong ? 2.2 : 1.1} opacity={tr.strong ? 1 : 0.45} />)}
            </g>
            {mode === "winner" && <circle cx={hook} cy={52 + 92 * (1 - Math.exp(-2.6 * 0.2))} r="4" fill="var(--color-phosphor)" opacity={0.6 + 0.4 * Math.sin(t * 5)} filter="url(#phos)" />}
          </svg>
          <div className="scanlines absolute inset-0 rounded-full" />
        </div>
      </div>
      {label && <span className="absolute bottom-[3.5%] left-1/2 -translate-x-1/2 font-mono text-[9px] tracking-[0.3em] text-white/35">{label}</span>}
    </div>
  );
}
