import "server-only";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { firebaseConfig } from "./firebaseConfig";

// Google's public keys for Firebase ID tokens. No service-account secret is needed to verify them.
const JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));

export type FirebaseUser = { uid: string; email: string; emailVerified: boolean; name: string };

export async function verifyFirebaseToken(idToken: string): Promise<FirebaseUser> {
  const projectId = firebaseConfig.projectId;
  const { payload } = await jwtVerify(idToken, JWKS, {
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
    algorithms: ["RS256"],
  });
  const email = String(payload.email ?? "").toLowerCase();
  if (!payload.sub || !email) throw new Error("Token has no user or email");
  return {
    uid: String(payload.sub),
    email,
    emailVerified: payload.email_verified === true,
    name: String(payload.name ?? email.split("@")[0]),
  };
}
