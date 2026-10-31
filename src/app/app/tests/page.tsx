import Link from "next/link";
import { Plus, Trophy } from "lucide-react";
import { requireViewer } from "@/lib/auth";
import { listBrands, listTests } from "@/lib/queries";
import { ButtonLink, Card } from "@/components/ui";
import { Thumb } from "@/components/Thumb";
import { TestStatus } from "@/components/TestStatus";

export const dynamic = "force-dynamic";
const GOAL = { thumbstop: "Stop the scroll", clicks: "Clicks", purchases: "Purchases" } as const;

export default async function TestsPage({ searchParams }: { searchParams: Promise<{ brand?: string }> }) {
  const viewer = await requireViewer();
  const { brand: brandId } = await searchParams;
  const [tests, brands] = await Promise.all([listTests(viewer.workspace.id, { brandId }), listBrands(viewer.workspace.id)]);
  const brand = brands.find((b) => b.id === brandId);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">{brand ? "Brand" : "All brands"}</p>
          <h1 className="mt-1 font-serif text-5xl leading-none tracking-tight">{brand?.name ?? "Tests"}</h1>
        </div>
        <ButtonLink href="/app/tests/new"><Plus className="size-4" />New test</ButtonLink>
      </header>

      {tests.length === 0 ? (
        <Card className="grid place-items-center px-6 py-20 text-center">
          <p className="font-medium">No tests yet</p>
          <p className="mt-1 text-sm text-muted">Upload a few creatives to get your first predicted ranking.</p>
          <ButtonLink href="/app/tests/new" className="mt-5"><Plus className="size-4" />New test</ButtonLink>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="hidden grid-cols-[1fr_140px_200px_110px] gap-4 border-b border-line px-5 py-3 text-xs font-medium text-faint md:grid">
            <span>Test</span><span>Goal</span><span>Predicted winner</span><span>Status</span>
          </div>
          <ul className="divide-y divide-line">
            {tests.map((t) => (
              <li key={t.id}>
                <Link href={`/app/tests/${t.id}`} className="grid items-center gap-4 px-5 py-3.5 transition hover:bg-surface-2 md:grid-cols-[1fr_140px_200px_110px]">
                  <div className="flex min-w-0 items-center gap-3">
                    <Thumb url={t.thumb?.url} mediaType={t.thumb?.mediaType} className="size-11 shrink-0 rounded-lg" />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{t.name}</p>
                      <p className="truncate text-xs text-muted">
                        {t.brand.name} · {t.creativeCount} creatives · {t.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}
                      </p>
                    </div>
                  </div>
                  <span className="hidden text-sm text-muted md:block">{GOAL[t.goal]}</span>
                  <span className="hidden min-w-0 items-center gap-2 text-sm md:flex">
                    {t.winner ? <><Trophy className="size-3.5 shrink-0 text-accent" /><span className="truncate">{t.winner.label}</span><span className="ml-auto tabular-nums text-accent">{Math.round(t.winner.score)}</span></> : <span className="text-faint">–</span>}
                  </span>
                  <span><TestStatus status={t.status} /></span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
