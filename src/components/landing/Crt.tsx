"use client";

import { useEffect, useState } from "react";

const CMD = `preflight run diwali-hooks --panel "metro women 25-34"`;
const ROWS = [
  { id: "AD_01", name: "price-first", score: 71 },
  { id: "AD_02", name: "ugc-unbox", score: 58 },
  { id: "AD_03", name: "founder", score: 34 },
  { id: "AD_04", name: "studio-shot", score: 19 },
];
const BAR = 20;

/** A CRT running a (sample) Preflight session: command, panel, bars filling, verdict. Loops. */
export function Crt({ className = "" }: { className?: string }) {
  const [t, setT] = useState(0); // ticks of 60ms
  useEffect(() => {
    const id = setInterval(() => setT((x) => (x > 230 ? 0 : x + 1)), 60);
    return () => clearInterval(id);
  }, []);

  const typed = CMD.slice(0, Math.min(CMD.length, t));
  const afterCmd = t - CMD.length;
  const panelDots = Math.max(0, Math.min(8, Math.floor((afterCmd - 4) / 3)));
  const barStart = CMD.length + 34;
  const fill = (i: number) => {
    const p = Math.max(0, Math.min(1, (t - barStart - i * 6) / 26));
    return p * ROWS[i].score;
  };
  const done = t > barStart + 3 * 6 + 30;

  return (
    <div className={`relative ${className}`}>
      {/* cabinet */}
      <div className="plastic-dark relative rounded-[22px] p-[5%] pb-0 shadow-[0_40px_80px_-20px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.08)]">
        <div className="rounded-[18px] bg-black/70 p-[4%] shadow-[inset_0_0_0_2px_#000,inset_0_6px_18px_rgb(0_0_0/0.9)]">
          <div className="screen-glass scanlines relative aspect-[4/3] overflow-hidden rounded-[28px/22px] bg-[radial-gradient(ellipse_at_center,#0a1f15,#020604_75%)] animate-flicker">
            <div className="phosphor absolute inset-0 overflow-hidden p-[6%] font-mono text-[clamp(7px,1.05vw,13px)] leading-[1.55] whitespace-pre">
              <div><span className="opacity-60">~ </span>$ {typed}{t <= CMD.length && <span className="animate-blink">▋</span>}</div>
              {afterCmd > 2 && <div className="opacity-80">assembling panel {"●".repeat(panelDots)}{"○".repeat(8 - panelDots)} {panelDots === 8 && "8 viewers"}</div>}
              {t > barStart - 6 && <div className="mt-[3%] opacity-60">watching every second ...</div>}
              {t > barStart - 2 && ROWS.map((r, i) => {
                const v = fill(i);
                const n = Math.round((v / 100) * BAR * 1.35);
                return (
                  <div key={r.id} className={i === 0 && done ? "" : i === 0 ? "" : "opacity-85"}>
                    {r.id} {r.name.padEnd(12)}{"█".repeat(Math.min(n, BAR))}{"░".repeat(Math.max(0, BAR - n))} {String(Math.round(v)).padStart(3)}
                  </div>
                );
              })}
              {done && <div className="mt-[3%]">▲ winner AD_01 · launch it<span className="animate-blink">▋</span></div>}
            </div>
            <span className="absolute right-[5%] bottom-[5%] z-[3] font-mono text-[9px] tracking-widest text-phosphor/40">SAMPLE</span>
          </div>
        </div>
        {/* chin */}
        <div className="flex items-center justify-between px-[3%] py-[3%]">
          <span className="rounded-sm border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-[10px] tracking-[0.3em] text-white/50">PREFLIGHT</span>
          <span className="hidden font-mono text-[9px] tracking-[0.25em] text-white/30 sm:inline">PF-128 MONITOR</span>
          <span className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-phosphor shadow-[0_0_8px_var(--color-phosphor)]" />
            <span className="h-4 w-6 rounded-[3px] bg-gradient-to-b from-[#3a3d3c] to-[#1b1d1c] shadow-[inset_0_1px_0_rgb(255_255_255/0.15)]" />
          </span>
        </div>
      </div>
      {/* feet */}
      <div className="mx-auto h-2 w-[86%] rounded-b-xl bg-[#0b0c0c]" />
    </div>
  );
}
