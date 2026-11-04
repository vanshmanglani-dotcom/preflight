"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import type { AuthState } from "@/app/(auth)/actions";

const input = "h-11 w-full rounded-lg border border-line-strong bg-surface px-3.5 text-sm outline-none transition placeholder:text-faint focus:border-accent/60 focus:ring-4 focus:ring-accent/10";

const GOOGLE_ERRORS: Record<string, string> = {
  google: "Google sign-in didn't finish. Try again.",
  google_off: "Google sign-in isn't set up yet. Use email for now.",
  google_unverified: "Your Google email isn't verified. Use email and password instead.",
};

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

export function AuthForm({ mode, action, google = false, errorCode }: {
  mode: "login" | "signup";
  action: (s: AuthState, f: FormData) => Promise<AuthState>;
  google?: boolean;
  errorCode?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const signup = mode === "signup";
  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-2">
        <h1 className="font-serif text-5xl leading-none tracking-tight">{signup ? <>Create your <span className="italic">workspace</span></> : <>Welcome <span className="italic">back</span></>}</h1>
        <p className="text-sm text-muted">
          {signup ? "Start predicting which creatives win. Free while in beta." : "Log in to see your tests and predictions."}
        </p>
      </div>
      {google && (
        <>
          <a href="/api/auth/google" className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-line-strong bg-surface text-sm font-medium transition hover:border-accent/50 hover:bg-surface-2">
            <GoogleIcon /> Continue with Google
          </a>
          <div className="flex items-center gap-3 text-xs text-faint">
            <span className="h-px flex-1 bg-line" /> or with email <span className="h-px flex-1 bg-line" />
          </div>
        </>
      )}
      {!state?.error && errorCode && GOOGLE_ERRORS[errorCode] && (
        <p className="rounded-lg border border-bad/30 bg-bad/10 px-3 py-2 text-sm text-bad">{GOOGLE_ERRORS[errorCode]}</p>
      )}
      <div className="space-y-3">
        {signup && (
          <div className="grid grid-cols-2 gap-3">
            <input name="name" placeholder="Your name" autoComplete="name" required className={input} />
            <input name="company" placeholder="Company or team" autoComplete="organization" required className={input} />
          </div>
        )}
        <input name="email" type="email" placeholder="Work email" autoComplete="email" defaultValue={state?.email} required className={input} />
        <input name="password" type="password" placeholder={signup ? "Password (8+ characters)" : "Password"} autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 8 : undefined} required className={input} />
      </div>
      {state?.error && <p className="rounded-lg border border-bad/30 bg-bad/10 px-3 py-2 text-sm text-bad">{state.error}</p>}
      <button disabled={pending} className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent text-sm font-semibold text-accent-ink transition hover:brightness-110 disabled:opacity-60">
        {pending ? <Loader2 className="size-4 animate-spin" /> : <>{signup ? "Create workspace" : "Log in"}<ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></>}
      </button>
      <p className="text-center text-sm text-muted">
        {signup ? "Already have an account? " : "New to Preflight? "}
        <Link href={signup ? "/login" : "/signup"} className="font-medium text-fg underline-offset-4 hover:underline">
          {signup ? "Log in" : "Create a workspace"}
        </Link>
      </p>
      <p className="text-center text-xs text-faint">
        By continuing you agree to our <Link href="/terms" className="underline underline-offset-2 hover:text-fg">Terms</Link> and <Link href="/privacy" className="underline underline-offset-2 hover:text-fg">Privacy Policy</Link>.
      </p>
    </form>
  );
}
