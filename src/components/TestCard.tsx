import Link from "next/link";
import { ArrowUpRight, Trophy } from "lucide-react";
import type { TestSummary } from "@/lib/queries";
import { Thumb } from "./Thumb";
import { TestStatus } from "./TestStatus";

const when = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

export function TestCard({ t, i = 0 }: { t: TestSummary; i?: number }) {
  return (
    <Link href={`/app/tests/${t.id}`}
      className="group animate-fade-up overflow-hidden rounded-2xl border border-line bg-surface transition hover:-translate-y-0.5 hover:border-line-strong hover:shadow-2xl hover:shadow-black/40"
      style={{ animationDelay: `${i * 0.05}s` }}>
      <div className="relative">
        <Thumb url={t.thumb?.url} mediaType={t.thumb?.mediaType} className="aspect-[16/10] w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/10 to-transparent" />
        <div className="absolute top-3 left-3"><TestStatus status={t.status} /></div>
        <ArrowUpRight className="absolute top-3 right-3 size-4 text-fg opacity-0 transition group-hover:opacity-100" />
      </div>
      <div className="space-y-3 p-4 pt-1">
        <div>
          <p className="truncate font-medium">{t.name}</p>
          <p className="text-xs text-muted">{t.brand.name} · {t.creativeCount} creatives · {when(t.createdAt)}</p>
        </div>
        {t.winner ? (
          <div className="flex items-center gap-2 rounded-lg bg-surface-2 px-3 py-2 text-xs">
            <Trophy className="size-3.5 text-accent" />
            <span className="truncate text-muted">Winner: <span className="text-fg">{t.winner.label}</span></span>
            <span className="ml-auto font-semibold tabular-nums text-accent">{Math.round(t.winner.score)}</span>
          </div>
        ) : (
          <div className="rounded-lg bg-surface-2 px-3 py-2 text-xs text-faint">No prediction yet</div>
        )}
      </div>
    </Link>
  );
}
