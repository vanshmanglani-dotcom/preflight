import { NextResponse, type NextRequest } from "next/server";
import { OAUTH_COOKIE, googleEnabled, startGoogle } from "@/lib/google";

export async function GET(req: NextRequest) {
  if (!googleEnabled()) return NextResponse.redirect(new URL("/login?error=google_off", req.url));
  const { url, cookie } = startGoogle(req.nextUrl.origin);
  const res = NextResponse.redirect(url);
  res.cookies.set(OAUTH_COOKIE, cookie, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax",
    path: "/api/auth/google", maxAge: 600,
  });
  return res;
}
