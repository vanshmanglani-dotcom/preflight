"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import type { AuthState } from "@/app/(auth)/actions";

const input = "h-11 w-full rounded-lg border border-line-strong bg-surface px-3.5 text-sm outline-none transition placeholder:text-faint focus:border-accent/60 focus:ring-4 focus:ring-accent/10";

export function AuthForm({ mode, action }: { mode: "login" | "signup"; action: (s: AuthState, f: FormData) => Promise<AuthState> }) {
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
    </form>
  );
}
