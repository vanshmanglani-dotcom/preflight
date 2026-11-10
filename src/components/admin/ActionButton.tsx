"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui";
import type { ActionResult } from "@/app/app/admin/actions";

/** Runs one admin action, with an optional confirm step and an inline error. */
export function ActionButton({ action, label, confirm, variant = "secondary", askReason }: {
  action: (reason?: string) => Promise<ActionResult>;
  label: string;
  confirm?: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  askReason?: string;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");

  const run = (r?: string) => start(async () => {
    setError(null);
    const res = await action(r).catch((e: Error) => ({ ok: false as const, error: e.message }));
    if (!res.ok) setError(res.error);
    else setAsking(false);
  });

  if (asking) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <input autoFocus value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder={askReason}
          className="h-8 w-56 rounded-lg border border-line-strong bg-surface px-2.5 text-[13px] outline-none focus:border-accent/60" />
        <Button size="sm" variant={variant} disabled={pending} onClick={() => run(reason)}>{pending ? <Loader2 className="size-3.5 animate-spin" /> : label}</Button>
        <Button size="sm" variant="ghost" onClick={() => setAsking(false)}>Cancel</Button>
        {error && <span className="text-xs text-bad">{error}</span>}
      </div>
    );
  }
  return (
    <span className="inline-flex items-center gap-2">
      <Button size="sm" variant={variant} disabled={pending}
        onClick={() => {
          if (askReason) return setAsking(true);
          if (confirm && !window.confirm(confirm)) return;
          run();
        }}>
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : label}
      </Button>
      {error && <span className="text-xs text-bad">{error}</span>}
    </span>
  );
}
