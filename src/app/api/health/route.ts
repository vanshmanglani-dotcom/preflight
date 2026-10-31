import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const checks: Record<string, string> = {
    gemini: process.env.GEMINI_API_KEY ? "key set" : "missing GEMINI_API_KEY",
  };
  try {
    await db.execute(sql`select 1`);
    checks.database = "ok";
  } catch (e) {
    checks.database = `error: ${(e as Error).message}`;
  }
  const ok = checks.database === "ok" && checks.gemini === "key set";
  return NextResponse.json({ ok, checks }, { status: ok ? 200 : 503 });
}
