import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { adminStats, recentAdminEvents, recentFailedJobs, stuckTests } from "@/lib/adminQueries";
import { AdminNav } from "@/components/admin/AdminNav";
import { ActionButton } from "@/components/admin/ActionButton";
import { Card, StatTile } from "@/components/ui";
import { markTestFailed, retryTest } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Preflight" };

const when = (d: Date) => d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default async function AdminHome() {
  await requireAdmin();
  const [s, stuck, failed, events] = await Promise.all([adminStats(), stuckTests(), recentFailedJobs(), recentAdminEvents()]);
  const gemini = Boolean(process.env.GEMINI_API_KEY);

  return (
    <div className="space-y-8">
      <AdminNav active="/app/admin" pending={s.library.pending} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Users" value={s.usersTotal} hint={`+${s.users7d} in the last 7 days`} />
        <StatTile label="Tests" value={Object.values(s.tests).reduce((a, b) => a + b, 0)} hint={`${s.tests.processing ?? 0} running · ${s.tests.failed ?? 0} failed`} />
        <StatTile label="Library" value={s.library.approved ?? 0} hint={`${s.library.pending ?? 0} waiting for review`} />
        <StatTile label="Job queue" value={(s.jobs.queued ?? 0) + (s.jobs.running ?? 0)} hint={`${s.failed24h} failed in 24h`} />
      </div>

      {!gemini && <p className="rounded-xl border border-bad/30 bg-bad/10 px-4 py-3 text-sm text-bad">GEMINI_API_KEY is missing. No test can run until it&apos;s set in Vercel.</p>}

      <section className="space-y-3">
        <h2 className="font-semibold">Possibly stuck tests <span className="font-normal text-muted">· running for over 30 minutes</span></h2>
        {stuck.length === 0 ? <p className="text-sm text-muted">None. Everything is moving.</p> : (
          <Card className="divide-y divide-line">
            {stuck.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div><p className="font-medium">{t.name}</p><p className="text-xs text-muted">{t.brand} · started {when(t.createdAt)}</p></div>
                <div className="flex gap-2">
                  <ActionButton label="Retry" action={retryTest.bind(null, t.id)} confirm="Restart this test from scratch?" />
                  <ActionButton label="Stop" variant="danger" action={markTestFailed.bind(null, t.id)} confirm="Stop this test and mark it failed?" />
                </div>
              </div>
            ))}
          </Card>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Recent failed AI jobs</h2>
        {failed.length === 0 ? <p className="text-sm text-muted">No failures.</p> : (
          <Card className="divide-y divide-line text-sm">
            {failed.map((j) => (
              <div key={j.id} className="grid gap-1 px-5 py-3 md:grid-cols-[110px_1fr_160px] md:gap-4">
                <span className="font-mono text-xs text-muted">{j.kind} ×{j.attempts}</span>
                <span className="break-words text-bad">{j.lastError ?? "Unknown error"}</span>
                <Link href={`/app/admin/tests?focus=${j.testId}`} className="text-xs text-muted hover:text-fg md:text-right">{when(j.createdAt)}</Link>
              </div>
            ))}
          </Card>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Admin activity</h2>
        {events.length === 0 ? <p className="text-sm text-muted">No admin actions yet.</p> : (
          <Card className="divide-y divide-line text-sm">
            {events.map((e) => (
              <div key={e.id} className="flex flex-wrap justify-between gap-2 px-5 py-2.5">
                <span><span className="text-fg">{e.admin ?? "Removed user"}</span> <span className="text-muted">{e.action}</span></span>
                <span className="text-xs text-faint">{when(e.createdAt)}</span>
              </div>
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}
