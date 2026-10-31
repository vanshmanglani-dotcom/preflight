/** Static, clearly-labelled product preview for the landing page. */
const CREATIVES = [
  { name: "Price-first hook", score: 71, color: "var(--color-accent)", pts: [1, 0.82, 0.74, 0.69, 0.6, 0.55, 0.51, 0.46, 0.44, 0.41, 0.39] },
  { name: "UGC unboxing", score: 58, color: "#8b9bff", pts: [1, 0.7, 0.58, 0.52, 0.47, 0.41, 0.37, 0.33, 0.3, 0.27, 0.25] },
  { name: "Founder story", score: 34, color: "#ff9f6b", pts: [1, 0.52, 0.36, 0.3, 0.26, 0.22, 0.2, 0.18, 0.16, 0.15, 0.14] },
  { name: "Studio product shot", score: 19, color: "#5ee3d6", pts: [1, 0.38, 0.22, 0.16, 0.12, 0.1, 0.09, 0.08, 0.07, 0.06, 0.06] },
];

export function HeroDemo() {
  const W = 520, H = 220, L = 28, R = 8, T = 10, B = 22;
  const x = (i: number) => L + (i / 10) * (W - L - R);
  const y = (r: number) => T + (1 - r) * (H - T - B);
  return (
    <div className="relative mx-auto max-w-5xl text-left">
      <div className="absolute -inset-x-10 -top-10 -bottom-10 rounded-[40px] bg-accent/10 blur-3xl" />
      <div className="relative overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-2xl shadow-black/60">
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-3 text-xs text-faint">Diwali sale hooks · Metro women, 25-34 · 8 simulated viewers</span>
          <span className="ml-auto rounded-full bg-surface-3 px-2 py-0.5 text-[10px] text-faint">Example</span>
        </div>
        <div className="grid gap-px bg-line md:grid-cols-[1.35fr_1fr]">
          <div className="bg-surface p-5">
            <p className="text-sm font-medium">Attention race</p>
            <p className="mb-3 text-xs text-muted">Viewers still watching, second by second</p>
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
              {[0, 0.5, 1].map((r) => <line key={r} x1={L} x2={W - R} y1={y(r)} y2={y(r)} stroke="rgb(255 255 255 / 0.06)" />)}
              <line x1={x(3)} x2={x(3)} y1={T} y2={H - B} stroke="rgb(255 255 255 / 0.15)" strokeDasharray="3 4" />
              <text x={x(3) + 4} y={T + 10} fontSize="10" fill="var(--color-faint)">3s hook</text>
              {[0, 5, 10].map((t) => <text key={t} x={x(t)} y={H - 6} textAnchor="middle" fontSize="10" fill="var(--color-faint)">{t}s</text>)}
              {CREATIVES.slice().reverse().map((c, k) => {
                const d = c.pts.map((p, i) => `${i ? "L" : "M"}${x(i)} ${y(p)}`).join(" ");
                return <path key={c.name} d={d} fill="none" stroke={c.color} strokeWidth={k === 3 ? 2.5 : 1.5} pathLength={1} strokeDasharray="1"
                  className="animate-draw" style={{ animationDelay: `${0.4 + (3 - k) * 0.15}s` }} strokeLinejoin="round" />;
              })}
            </svg>
          </div>
          <div className="bg-surface p-5">
            <p className="mb-4 text-sm font-medium">Predicted ranking</p>
            <ul className="space-y-4">
              {CREATIVES.map((c, i) => (
                <li key={c.name} className="animate-fade-up" style={{ animationDelay: `${0.6 + i * 0.1}s` }}>
                  <div className="mb-1.5 flex items-center gap-2 text-sm">
                    <span className="font-mono text-xs text-faint">{i + 1}</span>
                    <span className="size-2 rounded-full" style={{ background: c.color }} />
                    <span className="truncate">{c.name}</span>
                    <span className="ml-auto font-semibold tabular-nums">{c.score}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-surface-3"><div className="h-full rounded-full" style={{ width: `${c.score}%`, background: i === 0 ? "var(--color-accent)" : "rgb(242 242 244 / 0.3)" }} /></div>
                </li>
              ))}
            </ul>
            <div className="mt-5 rounded-xl border border-line bg-bg/60 p-3 text-xs text-muted">
              <span className="text-bad">2.1s</span> &nbsp;Product appears too late. 5 of 8 viewers swiped before seeing it.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
