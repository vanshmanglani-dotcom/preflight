import { NextResponse, type NextRequest } from "next/server";

// Cheap gate: no session cookie -> login. The real check happens server-side in requireViewer().
export function middleware(req: NextRequest) {
  if (!req.cookies.has("pf_session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/app/:path*"] };
