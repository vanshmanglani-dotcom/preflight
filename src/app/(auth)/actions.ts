"use server";

import { redirect } from "next/navigation";
import { and, count, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { createSession, destroySession, hashPassword, verifyPassword } from "@/lib/auth";

export type AuthState = { error?: string; email?: string } | undefined;

const SignUp = z.object({
  name: z.string().trim().min(1, "What should we call you?").max(80),
  company: z.string().trim().min(1, "Add your company or team name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters").max(200),
});

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = SignUp.safeParse(Object.fromEntries(form));
  const email = String(form.get("email") ?? "");
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, email };
  const { name, company, password } = parsed.data;
  const [existing] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, parsed.data.email));
  if (existing) return { error: "An account with this email already exists. Log in instead.", email };

  const [ws] = await db.insert(schema.workspaces).values({ name: company }).returning();
  const [user] = await db.insert(schema.users).values({
    name, email: parsed.data.email, passwordHash: await hashPassword(password), workspaceId: ws.id,
  }).returning();
  await createSession(user.id);
  redirect("/app?welcome=1");
}

export async function logIn(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email) return { error: "Enter your email.", email };
  const [{ n }] = await db.select({ n: count() }).from(schema.loginAttempts)
    .where(and(eq(schema.loginAttempts.email, email), gt(schema.loginAttempts.createdAt, new Date(Date.now() - 15 * 60_000))));
  if (n >= 8) return { error: "Too many attempts. Wait 15 minutes and try again.", email };
  const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email));
  if (user?.disabledAt) return { error: "This account has been disabled. Contact support.", email };
  if (user && !user.passwordHash) return { error: "This account uses Google. Use \"Continue with Google\" above.", email };
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    await db.insert(schema.loginAttempts).values({ email });
    return { error: "That email and password don't match.", email };
  }
  await db.delete(schema.loginAttempts).where(eq(schema.loginAttempts.email, email));
  await createSession(user.id);
  redirect("/app");
}

export async function logOut() {
  await destroySession();
  redirect("/");
}
