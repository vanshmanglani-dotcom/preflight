import Link from "next/link";
import { Logo } from "@/components/ui";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/"><Logo /></Link>
        <div className="flex flex-1 items-center">
          <div className="w-full max-w-sm animate-fade-up">{children}</div>
        </div>
      </div>
      <aside className="relative hidden overflow-hidden border-l border-line bg-surface lg:block">
        <div className="glow absolute inset-0" />
        <div className="grid-lines absolute inset-0" />
        <div className="relative flex h-full flex-col justify-end p-12">
          <AuthVisual />
          <p className="mt-10 max-w-md text-2xl font-medium leading-snug tracking-tight">
            Every ad you launch is a bet. <span className="text-muted">Preflight tells you which bets to place before you spend.</span>
          </p>
        </div>
      </aside>
    </div>
  );
}

function AuthVisual() {
  const rows = [
    { name: "Hook: price first", score: 71 },
    { name: "UGC unboxing", score: 58 },
    { name: "Founder story", score: 34 },
    { name: "Studio product shot", score: 19 },
  ];
  return (
    <div className="max-w-md rounded-2xl border border-line-strong bg-bg/70 p-5 backdrop-blur">
      <div className="mb-4 flex items-center justify-between text-xs text-muted">
        <span>Predicted ranking</span><span className="font-mono">8 simulated viewers</span>
      </div>
      <ul className="space-y-3">
        {rows.map((r, i) => (
          <li key={r.name} className="animate-fade-up" style={{ animationDelay: `${0.15 + i * 0.1}s` }}>
            <div className="mb-1 flex justify-between text-sm"><span>#{i + 1} {r.name}</span><span className="tabular-nums text-muted">{r.score}</span></div>
            <div className="h-1.5 rounded-full bg-surface-3"><div className={`h-full rounded-full ${i === 0 ? "bg-accent" : "bg-fg/30"}`} style={{ width: `${r.score}%` }} /></div>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[11px] text-faint">Illustrative example</p>
    </div>
  );
}
