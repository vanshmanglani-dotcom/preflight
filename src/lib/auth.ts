import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes, scrypt as _scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt, isNull, lt } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db, schema } from "@/db";

const scrypt = promisify(_scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
export const SESSION_COOKIE = "pf_session";
const SESSION_DAYS = 30;

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string | null) {
  if (!stored) return false;
  const [algo, saltB64, keyB64] = stored.split("$");
  if (algo !== "scrypt" || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, "base64");
  const actual = await scrypt(password, Buffer.from(saltB64, "base64"), expected.length);
  return timingSafeEqual(actual, expected);
}

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5);
  // Housekeeping: drop this user's expired sessions so the table doesn't grow forever
  await db.delete(schema.sessions).where(and(eq(schema.sessions.userId, userId), lt(schema.sessions.expiresAt, new Date())));
  await db.insert(schema.sessions).values({ id: sha256(token), userId, expiresAt });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(schema.sessions).where(eq(schema.sessions.id, sha256(token)));
  jar.delete(SESSION_COOKIE);
}

export type Viewer = {
  user: { id: string; name: string; email: string };
  workspace: { id: string; name: string };
  isAdmin: boolean;
};

/** Emails listed in ADMIN_EMAILS (comma-separated) are always admins, so the first admin can be set without the database. */
const adminEmails = () => (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
export const isAdminUser = (u: { email: string; role: string }) => u.role === "admin" || adminEmails().includes(u.email.toLowerCase());

/** The signed-in user and their workspace, or null. */
export async function getViewer(): Promise<Viewer | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db
    .select({
      userId: schema.users.id, name: schema.users.name, email: schema.users.email, role: schema.users.role,
      workspaceId: schema.workspaces.id, workspaceName: schema.workspaces.name,
    })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .innerJoin(schema.workspaces, eq(schema.workspaces.id, schema.users.workspaceId))
    .where(and(eq(schema.sessions.id, sha256(token)), gt(schema.sessions.expiresAt, new Date()), isNull(schema.users.disabledAt)));
  if (!row) return null;
  return {
    user: { id: row.userId, name: row.name, email: row.email },
    workspace: { id: row.workspaceId, name: row.workspaceName },
    isAdmin: isAdminUser({ email: row.email, role: row.role }),
  };
}

/** For admin pages: anyone else gets a plain 404, so the admin area isn't advertised. */
export async function requireAdmin() {
  const v = await getViewer();
  if (!v) redirect("/login");
  if (!v.isAdmin) notFound();
  return v;
}

/** For admin server actions and API routes: throws instead of rendering. */
export async function assertAdmin() {
  const v = await getViewer();
  if (!v?.isAdmin) throw new Error("Not allowed");
  return v;
}

/** For pages: the viewer, or a redirect to /login. */
export async function requireViewer() {
  const v = await getViewer();
  if (!v) redirect("/login");
  return v;
}

/** For API routes: does this test belong to the viewer's workspace? */
export async function testInWorkspace(testId: string, workspaceId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(testId)) return false;
  const [row] = await db
    .select({ id: schema.tests.id })
    .from(schema.tests)
    .innerJoin(schema.brands, eq(schema.brands.id, schema.tests.brandId))
    .where(and(eq(schema.tests.id, testId), eq(schema.brands.workspaceId, workspaceId)));
  return Boolean(row);
}
