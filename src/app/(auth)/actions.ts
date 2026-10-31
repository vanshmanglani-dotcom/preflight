"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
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
  const [user] = email ? await db.select().from(schema.users).where(eq(schema.users.email, email)) : [];
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "That email and password don't match.", email };
  }
  await createSession(user.id);
  redirect("/app");
}

export async function logOut() {
  await destroySession();
  redirect("/");
}
