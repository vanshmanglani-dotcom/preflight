import "server-only";
import { createHash, randomBytes } from "node:crypto";

export const OAUTH_COOKIE = "pf_oauth";

export function googleEnabled() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function redirectUri(origin: string) {
  return `${process.env.APP_URL ?? origin}/api/auth/google/callback`;
}

/** Build the Google consent URL with state + PKCE. Returns the URL and the cookie value to remember. */
export function startGoogle(origin: string) {
  const state = randomBytes(16).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri(origin),
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return { url: url.toString(), cookie: `${state}.${verifier}` };
}

export type GoogleProfile = { sub: string; email: string; emailVerified: boolean; name: string; givenName?: string };

/** Swap the code for tokens, then read the user's profile from Google. */
export async function finishGoogle(code: string, verifier: string, origin: string): Promise<GoogleProfile> {
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirectUri(origin),
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
  });
  if (!tokenRes.ok) throw new Error(`token exchange failed (${tokenRes.status})`);
  const { access_token } = (await tokenRes.json()) as { access_token: string };
  const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { authorization: `Bearer ${access_token}` },
  });
  if (!infoRes.ok) throw new Error(`userinfo failed (${infoRes.status})`);
  const u = (await infoRes.json()) as { sub: string; email: string; email_verified: boolean; name?: string; given_name?: string };
  return { sub: u.sub, email: u.email.toLowerCase(), emailVerified: Boolean(u.email_verified), name: u.name || u.email.split("@")[0], givenName: u.given_name };
}
