import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { createSession } from "@/lib/auth";
import { verifyFirebaseToken } from "@/lib/firebaseVerify";

/** The browser signs in with Google through Firebase, then sends us the ID token. We check it and start a Preflight session. */
export async function POST(req: NextRequest) {
  let idToken = "";
  try {
    idToken = String((await req.json())?.idToken ?? "");
  } catch {}
  if (!idToken) return NextResponse.json({ error: "Missing sign-in token." }, { status: 400 });

  let u;
  try {
    u = await verifyFirebaseToken(idToken);
  } catch (e) {
    console.error("[firebase] token check failed", e);
    return NextResponse.json({ error: "Google sign-in couldn't be verified. Try again." }, { status: 401 });
  }
  if (!u.emailVerified) return NextResponse.json({ error: "Your Google email isn't verified." }, { status: 403 });

  try {
    let isNew = false;
    let [user] = await db.select().from(schema.users).where(eq(schema.users.googleSub, u.uid));
    if (!user) {
      [user] = await db.select().from(schema.users).where(eq(schema.users.email, u.email));
      if (user) {
        await db.update(schema.users).set({ googleSub: u.uid }).where(eq(schema.users.id, user.id));
      } else {
        const first = u.name.split(" ")[0] || u.name;
        const [ws] = await db.insert(schema.workspaces).values({ name: `${first}'s workspace` }).returning();
        [user] = await db.insert(schema.users).values({
          name: u.name, email: u.email, googleSub: u.uid, passwordHash: null, workspaceId: ws.id,
        }).returning();
        isNew = true;
      }
    }
    if (user.disabledAt) return NextResponse.json({ error: "This account has been disabled. Contact support." }, { status: 403 });
    await createSession(user.id);
    return NextResponse.json({ redirect: isNew ? "/app?welcome=1" : "/app" });
  } catch (e) {
    console.error("[firebase] sign-in failed", e);
    return NextResponse.json({ error: "Sign-in failed on our side. Try again in a moment." }, { status: 500 });
  }
}
