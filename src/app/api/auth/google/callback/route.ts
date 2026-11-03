import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { createSession } from "@/lib/auth";
import { OAUTH_COOKIE, finishGoogle, googleEnabled } from "@/lib/google";

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const jar = await cookies();
  const saved = jar.get(OAUTH_COOKIE)?.value ?? "";
  jar.delete({ name: OAUTH_COOKIE, path: "/api/auth/google" });
  const [state, verifier] = saved.split(".");
  const code = params.get("code");

  if (!googleEnabled() || params.get("error") || !code || !state || state !== params.get("state")) {
    redirect("/login?error=google");
  }

  let userId: string;
  let isNew = false;
  try {
    const g = await finishGoogle(code!, verifier!, req.nextUrl.origin);
    if (!g.emailVerified) redirect("/login?error=google_unverified");

    const [bySub] = await db.select().from(schema.users).where(eq(schema.users.googleSub, g.sub));
    if (bySub) {
      userId = bySub.id;
    } else {
      const [byEmail] = await db.select().from(schema.users).where(eq(schema.users.email, g.email));
      if (byEmail) {
        // Same verified email already has an account: link Google to it.
        await db.update(schema.users).set({ googleSub: g.sub }).where(eq(schema.users.id, byEmail.id));
        userId = byEmail.id;
      } else {
        const [ws] = await db.insert(schema.workspaces).values({ name: `${g.givenName || g.name}'s workspace` }).returning();
        const [user] = await db.insert(schema.users).values({
          name: g.name, email: g.email, googleSub: g.sub, passwordHash: null, workspaceId: ws.id,
        }).returning();
        userId = user.id;
        isNew = true;
      }
    }
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e) throw e; // let redirect() through
    console.error("[google] sign-in failed", e);
    redirect("/login?error=google");
  }

  await createSession(userId);
  redirect(isNew ? "/app?welcome=1" : "/app");
}
