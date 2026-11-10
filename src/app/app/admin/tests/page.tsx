import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { adminStats, allTests } from "@/lib/adminQueries";
import { AdminNav } from "@/components/admin/AdminNav";
import { ActionButton } from "@/components/admin/ActionButton";
import { Card, Pill, cx } from "@/components/ui";
import { markTestFailed, retryTest } from "../actions";

export const dynamic = "force-dynamic";
const STATUSES = ["all", "processing", "failed", "ready", "draft"] as const;
const TONE = { ready: "good", processing: "accent", failed: "bad", draft: "neutral" } as const;
const when = (d: Date) => d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default async function AdminTests({ searchParams }: { searchParams: Promise<{ status?: string; focus?: string }> }) {
  await requireAdmin();
  const { status = "all", focus } = await searchParams;
  const [list, s] = await Promise.all([allTests(status === "all" ? undefined : status), adminStats()]);
  const rows = focus ? [...list.filter((t) => t.id === focus), ...list.filter((t) => t.id !== focus)] : list;

  return (
    <div className="space-y-6">
      <AdminNav active="/app/admin/tests" pending={s.library.pending} />
      <div className="flex flex-wrap gap-2">
        {STATUSES.map((t) => (
          <Link key={t} href={`/app/admin/tests?status=${t}`} className={cx("rounded-full px-3 py-1 text-sm capitalize", t === status ? "bg-surface-3 text-fg" : "text-muted hover:text-fg")}>{t}</Link>
        ))}
      </div>
      <Card className="divide-y divide-line">
        {rows.length === 0 && <p className="px-5 py-10 text-center text-sm text-muted">No tests.</p>}
        {rows.map((t) => (
          <div key={t.id} className={cx("flex flex-wrap items-center justify-between gap-3 px-5 py-3", t.id === focus && "bg-surface-2")}>
            <div className="min-w-0">
              <p className="font-medium">{t.name} <Pill tone={TONE[t.status]}>{t.status}</Pill></p>
              <p className="text-xs text-muted">{t.workspace ?? "No workspace"} · {t.brand} · {t.creatives} creatives · {when(t.createdAt)}{t.method ? ` · ${t.method}` : ""}</p>
              {t.error && <p className="mt-1 text-xs text-bad">{t.error}</p>}
            </div>
            <div className="flex gap-2">
              {t.creatives > 0 && <ActionButton label="Retry" action={retryTest.bind(null, t.id)} confirm="Restart this test from scratch?" />}
              {t.status === "processing" && <ActionButton label="Stop" variant="danger" action={markTestFailed.bind(null, t.id)} confirm="Stop this test and mark it failed?" />}
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}
