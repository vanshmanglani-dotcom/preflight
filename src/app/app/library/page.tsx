import Link from "next/link";
import { Plus } from "lucide-react";
import { requireViewer } from "@/lib/auth";
import { CATEGORIES, daysRunning, listApproved, listMine } from "@/lib/library";
import { judgementsForLibrary } from "@/lib/judge";
import { ButtonLink, Card, Pill, cx } from "@/components/ui";
import { LibraryCard } from "@/components/library/LibraryCard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Library · Preflight" };

const STATUS = { pending: ["warn", "Waiting for review"], approved: ["good", "Approved"], rejected: ["bad", "Not approved"] } as const;

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ category?: string; q?: string; tab?: string; sent?: string; attached?: string; sort?: string }> }) {
  const viewer = await requireViewer();
  const sp = await searchParams;
  const category = (CATEGORIES as readonly string[]).includes(sp.category ?? "") ? sp.category : undefined;
  const mine = sp.tab === "mine";
  const [ads, my] = await Promise.all([listApproved({ category, q: sp.q }), listMine(viewer.user.id)]);
  const scores = await judgementsForLibrary(ads.map((a) => a.id));
  const sorted = sp.sort === "score" ? [...ads].sort((a, b) => (scores.get(b.id)?.overall ?? -1) - (scores.get(a.id)?.overall ?? -1)) : ads;
  const qs = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams(Object.entries({ category, q: sp.q, ...p }).filter(([, v]) => v) as [string, string][]);
    return `/app/library${u.size ? `?${u}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Community</p>
          <h1 className="mt-1 font-serif text-5xl leading-none tracking-tight">Ad <span className="italic">library</span></h1>
          <p className="mt-2 max-w-xl text-sm text-muted">Ads the community thinks are worth learning from. Every submission is checked by our team before it shows here.</p>
        </div>
        <div className="flex gap-2">
          <ButtonLink href="/app/library/save-tool" variant="secondary">Save from Ad Library</ButtonLink>
          <ButtonLink href="/app/library/submit"><Plus className="size-4" />Submit an ad</ButtonLink>
        </div>
      </header>

      {sp.attached && (
        <p className="rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-accent">This ad was already in the library without a video. We added the one you captured.</p>
      )}
      {sp.sent && (
        <p className="rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-accent">Thanks! Your ad was sent for review. You can follow it under My submissions.</p>
      )}

      <nav className="flex gap-1 border-b border-line">
        {[["Board", qs({ tab: undefined })], [`My submissions (${my.length})`, qs({ tab: "mine" })]].map(([label, href], i) => (
          <Link key={href} href={href} className={cx("-mb-px border-b-2 px-3 py-2 text-sm", (i === 1) === mine ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg")}>{label}</Link>
        ))}
      </nav>

      {mine ? (
        my.length === 0 ? (
          <Card className="px-6 py-16 text-center text-sm text-muted">You haven&apos;t submitted any ads yet.</Card>
        ) : (
          <Card className="divide-y divide-line">
            {my.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <p className="font-medium">{a.brand} <span className="text-sm font-normal text-muted">· {a.category}</span></p>
                  <p className="mt-0.5 line-clamp-1 text-sm text-muted">{a.why}</p>
                  {a.status === "rejected" && a.rejectReason && <p className="mt-1 text-sm text-bad">Reason: {a.rejectReason}</p>}
                </div>
                <Pill tone={STATUS[a.status as keyof typeof STATUS]?.[0] ?? "neutral"}>{STATUS[a.status as keyof typeof STATUS]?.[1] ?? a.status}</Pill>
              </div>
            ))}
          </Card>
        )
      ) : (
        <>
          <form className="flex flex-wrap gap-2" action="/app/library">
            <input name="q" defaultValue={sp.q} placeholder="Search brand or notes" maxLength={80}
              className="h-9 w-64 rounded-lg border border-line-strong bg-surface px-3 text-sm outline-none focus:border-accent/60" />
            <select name="category" defaultValue={category ?? ""} className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-sm">
              <option value="">All categories</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select name="sort" defaultValue={sp.sort ?? ""} className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-sm">
              <option value="">Newest</option>
              <option value="score">Highest judge score</option>
            </select>
            <button className="h-9 rounded-lg border border-line-strong px-3 text-sm text-muted hover:text-fg">Filter</button>
          </form>
          {ads.length === 0 ? (
            <Card className="px-6 py-16 text-center">
              <p className="font-medium">{category || sp.q ? "No ads match that filter" : "The library is empty so far"}</p>
              <p className="mt-1 text-sm text-muted">Be the first to share an ad worth learning from.</p>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sorted.map((a) => (
                <LibraryCard key={a.id} ad={{ ...a, days: daysRunning(a.startedOn), judgement: scores.get(a.id) ?? null }} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
