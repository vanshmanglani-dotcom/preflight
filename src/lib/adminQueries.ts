import "server-only";
import { and, count, desc, eq, gt, inArray, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";

const { users, workspaces, tests, brands, jobs, libraryAds, adminEvents, creatives } = schema;
const ago = (ms: number) => new Date(Date.now() - ms);

export async function adminStats() {
  const [
    [{ usersTotal }], [{ users7d }], [{ workspacesTotal }], testsByStatus, jobsByStatus, [{ failed24h }], libraryByStatus,
  ] = await Promise.all([
    db.select({ usersTotal: count() }).from(users),
    db.select({ users7d: count() }).from(users).where(gt(users.createdAt, ago(7 * 864e5))),
    db.select({ workspacesTotal: count() }).from(workspaces),
    db.select({ status: tests.status, n: count() }).from(tests).groupBy(tests.status),
    db.select({ status: jobs.status, n: count() }).from(jobs).groupBy(jobs.status),
    db.select({ failed24h: count() }).from(jobs).where(and(eq(jobs.status, "failed"), gt(jobs.createdAt, ago(864e5)))),
    db.select({ status: libraryAds.status, n: count() }).from(libraryAds).groupBy(libraryAds.status),
  ]);
  const by = <T extends { status: string; n: number }>(rows: T[]) => Object.fromEntries(rows.map((r) => [r.status, Number(r.n)]));
  return {
    usersTotal, users7d, workspacesTotal,
    tests: by(testsByStatus), jobs: by(jobsByStatus), failed24h, library: by(libraryByStatus),
  };
}

/** Tests "processing" for over 30 minutes: probably stuck. */
export async function stuckTests() {
  return db.select({ id: tests.id, name: tests.name, createdAt: tests.createdAt, brand: brands.name })
    .from(tests).innerJoin(brands, eq(brands.id, tests.brandId))
    .where(and(eq(tests.status, "processing"), lt(tests.createdAt, ago(30 * 60_000))))
    .orderBy(desc(tests.createdAt)).limit(20);
}

export async function recentFailedJobs() {
  return db.select({ id: jobs.id, kind: jobs.kind, testId: jobs.testId, lastError: jobs.lastError, attempts: jobs.attempts, createdAt: jobs.createdAt })
    .from(jobs).where(eq(jobs.status, "failed")).orderBy(desc(jobs.createdAt)).limit(15);
}

export async function recentAdminEvents() {
  return db.select({ id: adminEvents.id, action: adminEvents.action, targetType: adminEvents.targetType, targetId: adminEvents.targetId, createdAt: adminEvents.createdAt, admin: users.name })
    .from(adminEvents).leftJoin(users, eq(users.id, adminEvents.adminId))
    .orderBy(desc(adminEvents.createdAt)).limit(15);
}

export async function libraryQueue(status: string) {
  return db.select({ ad: libraryAds, submitter: { name: users.name, email: users.email } })
    .from(libraryAds).leftJoin(users, eq(users.id, libraryAds.submittedBy))
    .where(eq(libraryAds.status, status))
    .orderBy(status === "pending" ? libraryAds.createdAt : desc(libraryAds.reviewedAt)).limit(100);
}

export async function allUsers(q?: string) {
  const rows = await db.select({
    id: users.id, name: users.name, email: users.email, role: users.role, disabledAt: users.disabledAt,
    createdAt: users.createdAt, google: sql<boolean>`${users.googleSub} is not null`, password: sql<boolean>`${users.passwordHash} is not null`,
    workspace: workspaces.name, workspaceId: workspaces.id,
  }).from(users).innerJoin(workspaces, eq(workspaces.id, users.workspaceId)).orderBy(desc(users.createdAt)).limit(500);
  const testCounts = rows.length
    ? await db.select({ ws: brands.workspaceId, n: count() }).from(tests).innerJoin(brands, eq(brands.id, tests.brandId))
      .where(inArray(brands.workspaceId, [...new Set(rows.map((r) => r.workspaceId))])).groupBy(brands.workspaceId)
    : [];
  const tc = new Map(testCounts.map((t) => [t.ws, Number(t.n)]));
  const needle = q?.trim().toLowerCase();
  return rows
    .filter((r) => !needle || r.name.toLowerCase().includes(needle) || r.email.toLowerCase().includes(needle) || r.workspace.toLowerCase().includes(needle))
    .map((r) => ({ ...r, tests: tc.get(r.workspaceId) ?? 0 }));
}

export async function allTests(status?: string) {
  const valid = ["draft", "processing", "ready", "failed"].includes(status ?? "");
  const rows = await db.select({ id: tests.id, name: tests.name, status: tests.status, error: tests.error, createdAt: tests.createdAt, method: tests.methodVersion, brand: brands.name, workspace: workspaces.name })
    .from(tests).innerJoin(brands, eq(brands.id, tests.brandId)).leftJoin(workspaces, eq(workspaces.id, brands.workspaceId))
    .where(valid ? eq(tests.status, status as "draft") : undefined)
    .orderBy(desc(tests.createdAt)).limit(200);
  const counts = rows.length
    ? await db.select({ testId: creatives.testId, n: count() }).from(creatives).where(inArray(creatives.testId, rows.map((r) => r.id))).groupBy(creatives.testId)
    : [];
  const cm = new Map(counts.map((c) => [c.testId, Number(c.n)]));
  return rows.map((r) => ({ ...r, creatives: cm.get(r.id) ?? 0 }));
}
