import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Download, Puzzle } from "lucide-react";
import { db, schema } from "@/db";
import { requireViewer } from "@/lib/auth";
import { Card, Pill } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Judge · Preflight" };

const TONE = { "Scale it": "good", "Worth testing": "accent", "Needs work": "warn", "Kill it": "bad" } as const;
const STEPS = [
  "Download the extension and unzip it.",
  "In Chrome, open chrome://extensions and turn on Developer mode (top right).",
  "Click Load unpacked and choose the unzipped preflight-extension folder.",
  "Pin Preflight from the puzzle icon. Stay logged in to Preflight in the same Chrome.",
  "Open any ad in Meta's Ad Library and click the Preflight icon.",
];

export default async function JudgeHome() {
  const viewer = await requireViewer();
  const rows = await db.select().from(schema.judgements).where(eq(schema.judgements.userId, viewer.user.id))
    .orderBy(desc(schema.judgements.createdAt)).limit(60);

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm text-muted">Chrome extension</p>
        <h1 className="mt-1 font-serif text-5xl leading-none tracking-tight">Judge any <span className="italic">ad</span></h1>
        <p className="mt-2 max-w-xl text-sm text-muted">Click the Preflight icon on an ad and it reacts like a real viewer first (what it feels, second by second), then scores it like a creative director.</p>
      </header>

      <Card className="grid gap-6 p-6 md:grid-cols-[auto_1fr] md:items-start">
        <div className="space-y-3">
          <div className="grid size-14 place-items-center rounded-2xl bg-accent text-accent-ink"><Puzzle className="size-6" /></div>
          <a href="/preflight-extension.zip" download className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink hover:brightness-110">
            <Download className="size-4" /> Download extension
          </a>
        </div>
        <ol className="space-y-2 text-sm">
          {STEPS.map((s, i) => (
            <li key={i} className="flex gap-3"><span className="font-mono text-faint">{i + 1}</span><span>{s}</span></li>
          ))}
          <li className="pt-1 text-xs text-faint">Works best on ads in Meta&apos;s Ad Library. On Facebook and Instagram feeds, some videos can only be read as their cover image.</li>
        </ol>
      </Card>

      <section className="space-y-3">
        <h2 className="font-semibold">Your judgements</h2>
        {rows.length === 0 ? (
          <Card className="px-6 py-12 text-center text-sm text-muted">Nothing judged yet. Install the extension and click it on an ad.</Card>
        ) : (
          <Card className="divide-y divide-line">
            {rows.map((j) => (
              <Link key={j.id} href={`/app/judge/${j.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-surface-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{j.brand || (j.adLibraryId ? `Ad ${j.adLibraryId}` : "Ad")}</p>
                  <p className="truncate text-xs text-muted">{j.result?.oneLiner ?? (j.status === "failed" ? j.error : "Judging…")}</p>
                </div>
                {j.status === "ready" && j.verdict
                  ? <span className="flex items-center gap-2"><span className="font-semibold tabular-nums">{j.overall}</span><Pill tone={TONE[j.verdict as keyof typeof TONE] ?? "neutral"}>{j.verdict}</Pill></span>
                  : <Pill tone={j.status === "failed" ? "bad" : "neutral"}>{j.status === "failed" ? "Failed" : "Judging"}</Pill>}
              </Link>
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}
