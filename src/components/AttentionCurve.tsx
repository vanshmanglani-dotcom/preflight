/** Small retention chart: share of simulated viewers still watching at each second. */
export function AttentionCurve({ points, height = 64 }: { points: { t: number; retention: number }[]; height?: number }) {
  if (points.length < 2) return null;
  const W = 280, H = height, pad = 4;
  const maxT = points[points.length - 1].t || 1;
  const x = (t: number) => pad + (t / maxT) * (W - 2 * pad);
  const y = (r: number) => pad + (1 - r) * (H - 2 * pad);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)} ${y(p.retention).toFixed(1)}`).join(" ");
  const area = `${line} L${x(maxT)} ${H - pad} L${x(0)} ${H - pad} Z`;
  const at3 = points.find((p) => p.t === 3);
  return (
    <figure className="space-y-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Simulated viewer retention over time">
        <line x1={pad} x2={W - pad} y1={y(0.5)} y2={y(0.5)} stroke="#e5e5e5" strokeDasharray="3 3" />
        {maxT >= 3 && <line x1={x(3)} x2={x(3)} y1={pad} y2={H - pad} stroke="#d4d4d4" />}
        <path d={area} fill="#171717" fillOpacity="0.06" />
        <path d={line} fill="none" stroke="#171717" strokeWidth="1.5" />
      </svg>
      <figcaption className="flex justify-between text-xs text-neutral-500">
        <span>0s</span>
        {at3 && <span>{Math.round(at3.retention * 100)}% still watching at 3s</span>}
        <span>{maxT}s</span>
      </figcaption>
    </figure>
  );
}
