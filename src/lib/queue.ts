import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { MAX_ATTEMPTS } from "./method";

export type Job = typeof schema.jobs.$inferSelect;
type NewJob = typeof schema.jobs.$inferInsert;

export async function enqueue(jobs: NewJob[]) {
  for (let i = 0; i < jobs.length; i += 200) await db.insert(schema.jobs).values(jobs.slice(i, i + 200));
}

const toJob = (r: Record<string, unknown>): Job => ({
  id: r.id as string, testId: r.test_id as string, creativeId: (r.creative_id as string) ?? null, kind: r.kind as string,
  payload: (r.payload as Record<string, unknown>) ?? {}, status: r.status as string, attempts: Number(r.attempts),
  runAfter: new Date(r.run_after as string), lockedAt: r.locked_at ? new Date(r.locked_at as string) : null,
  lastError: (r.last_error as string) ?? null, result: r.result ?? null, createdAt: new Date(r.created_at as string),
});

/**
 * Atomically claim one job. A job left "running" for 6+ minutes is assumed dead (its worker crashed) and reclaimed.
 * SKIP LOCKED means many workers can claim at once without taking the same job.
 */
export async function claimJob(): Promise<Job | null> {
  const res = await db.execute(sql`
    UPDATE jobs SET status = 'running', locked_at = now(), attempts = attempts + 1
    WHERE id = (
      SELECT id FROM jobs
      WHERE (status = 'queued' AND run_after <= now())
         OR (status = 'running' AND locked_at < now() - interval '6 minutes')
      ORDER BY created_at
      FOR UPDATE SKIP LOCKED
      LIMIT 1
    )
    RETURNING *`);
  const row = (res as unknown as { rows: Record<string, unknown>[] }).rows?.at(0);
  return row ? toJob(row) : null;
}

export async function completeJob(id: string, result: unknown) {
  await db.update(schema.jobs).set({ status: "done", result: result as object, lockedAt: null, lastError: null }).where(eq(schema.jobs.id, id));
}

/** Retry with exponential backoff (longer for rate limits); give up after MAX_ATTEMPTS. Returns true if it gave up. */
export async function failJob(job: Job, err: unknown) {
  const msg = (err as Error)?.message?.slice(0, 500) ?? String(err);
  const rateLimited = /429|rate|quota|exhausted/i.test(msg);
  if (job.attempts >= MAX_ATTEMPTS) {
    await db.update(schema.jobs).set({ status: "failed", lastError: msg, lockedAt: null }).where(eq(schema.jobs.id, job.id));
    return true;
  }
  const delaySec = (rateLimited ? 45 : 10) * 2 ** (job.attempts - 1);
  await db.update(schema.jobs)
    .set({ status: "queued", lastError: msg, lockedAt: null, runAfter: sql`now() + make_interval(secs => ${delaySec})` })
    .where(eq(schema.jobs.id, job.id));
  return false;
}

export async function testProgress(testId: string) {
  const res = await db.execute(sql`SELECT status, count(*)::int AS n FROM jobs WHERE test_id = ${testId} GROUP BY status`);
  const rows = (res as unknown as { rows: { status: string; n: number }[] }).rows ?? [];
  const by = Object.fromEntries(rows.map((r) => [r.status, Number(r.n)]));
  const total = rows.reduce((a, r) => a + Number(r.n), 0);
  return { total, done: by.done ?? 0, failed: by.failed ?? 0, running: by.running ?? 0, queued: by.queued ?? 0 };
}

/** Seconds until the next queued job is due (0 = now), or null if nothing is queued. */
export async function nextDueIn(): Promise<number | null> {
  const res = await db.execute(sql`SELECT EXTRACT(EPOCH FROM (min(run_after) - now()))::float AS s FROM jobs WHERE status = 'queued'`);
  const s = (res as unknown as { rows: { s: number | null }[] }).rows?.at(0)?.s;
  return s == null ? null : Math.max(0, Number(s));
}

/** True if nobody has picked up a job for this test recently while work is waiting: the queue needs a nudge. */
export async function isStalled(testId: string) {
  const res = await db.execute(sql`
    SELECT
      count(*) FILTER (WHERE status = 'queued' AND run_after <= now())::int AS due,
      count(*) FILTER (WHERE status = 'running' AND locked_at > now() - interval '45 seconds')::int AS active
    FROM jobs WHERE test_id = ${testId}`);
  const r = (res as unknown as { rows: { due: number; active: number }[] }).rows?.at(0);
  return !!r && Number(r.due) > 0 && Number(r.active) === 0;
}

/** Start background workers by calling our own worker endpoint. Never throws. */
export async function kickWorkers(origin: string, n: number) {
  await Promise.all(Array.from({ length: n }, () =>
    fetch(`${origin}/api/queue/work`, { method: "POST", headers: { "x-preflight-worker": "1" }, cache: "no-store" }).catch(() => null),
  ));
}

export async function deleteJobsForTest(testId: string) {
  await db.delete(schema.jobs).where(and(eq(schema.jobs.testId, testId)));
}
