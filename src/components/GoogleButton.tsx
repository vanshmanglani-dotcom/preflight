"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { firebaseConfig } from "@/lib/firebaseConfig";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
    </svg>
  );
}

/** "Continue with Google" via Firebase: popup in the browser, then our server checks the token and signs you in. */
export function GoogleButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  type Fb = { auth: import("firebase/auth").Auth; mod: typeof import("firebase/auth") };
  const fb = useRef<Fb | null>(null);
  const loading = useRef<Promise<Fb> | null>(null);

  // Load Firebase before the click: Safari and phones block popups that open after a delay.
  const load = () => (loading.current ??= Promise.all([import("firebase/app"), import("firebase/auth")]).then(([app, mod]) => {
    const a = app.getApps()[0] ?? app.initializeApp(firebaseConfig);
    return (fb.current = { auth: mod.getAuth(a), mod });
  }));
  useEffect(() => { load().catch(() => { loading.current = null; }); }, []);

  async function go() {
    setBusy(true);
    setError(null);
    try {
      const { auth, mod } = fb.current ?? (await load());
      const { GoogleAuthProvider, signInWithPopup, signOut } = mod;
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const cred = await signInWithPopup(auth, provider);
      const idToken = await cred.user.getIdToken();
      const res = await fetch("/api/auth/firebase", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      const data = (await res.json().catch(() => ({}))) as { redirect?: string; error?: string };
      await signOut(auth).catch(() => {}); // Preflight keeps its own session; Firebase's isn't needed after this
      if (!res.ok || !data.redirect) throw new Error(data.error || "Sign-in failed. Try again.");
      window.location.assign(data.redirect);
    } catch (e) {
      const code = (e as { code?: string }).code ?? "";
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        setBusy(false);
        return;
      }
      setError(
        code === "auth/popup-blocked"
          ? "Your browser blocked the Google popup. Allow popups for this site and try again."
          : code === "auth/unauthorized-domain"
            ? "This site isn't approved for Google sign-in yet."
            : code === "auth/network-request-failed"
              ? "Couldn't reach Google. Check your connection and try again."
              : (e as Error).message || "Google sign-in didn't finish. Try again.",
      );
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <button type="button" onClick={go} disabled={busy}
        className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-line-strong bg-surface text-sm font-medium transition hover:border-accent/50 hover:bg-surface-2 disabled:opacity-60">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <GoogleIcon />} Continue with Google
      </button>
      {error && <p className="rounded-lg border border-bad/30 bg-bad/10 px-3 py-2 text-sm text-bad">{error}</p>}
    </div>
  );
}
