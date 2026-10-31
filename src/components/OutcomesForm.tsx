"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";

type Row = { creativeId: string; label: string; hookRate: string; ctr: string; roas: string; spend: string };
const FIELDS = [
  { key: "hookRate", label: "Hook rate %" },
  { key: "ctr", label: "CTR %" },
  { key: "roas", label: "ROAS" },
  { key: "spend", label: "Spend ₹" },
] as const;

export function OutcomesForm({ testId, initial }: { testId: string; initial: Row[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const set = (i: number, key: keyof Row, value: string) => { setState("idle"); setRows(rows.map((r, j) => (j === i ? { ...r, [key]: value } : r))); };
  const n = (v: string) => (v.trim() === "" ? null : Number(v));

  async function save() {
    setState("saving");
    const res = await fetch(`/api/tests/${testId}/outcomes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ outcomes: rows.map((r) => ({ creativeId: r.creativeId, hookRate: n(r.hookRate), ctr: n(r.ctr), roas: n(r.roas), spend: n(r.spend) })) }),
    });
    setState(res.ok ? "saved" : "error");
    if (res.ok) router.refresh();
  }

  return (
    <section className="overflow-hidden rounded-3xl border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h3 className="font-semibold">Real results</h3>
          <p className="text-xs text-muted">From Meta Ads Manager. Percentages as numbers, e.g. 1.8 for 1.8%.</p>
        </div>
        <button onClick={save} disabled={state === "saving"}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink transition hover:brightness-110 disabled:opacity-50">
          {state === "saving" ? <Loader2 className="size-4 animate-spin" /> : state === "saved" ? <Check className="size-4" /> : null}
          {state === "saved" ? "Saved" : "Save results"}
        </button>
      </div>
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-faint">
            <tr>
              <th className="px-5 py-3 font-medium">Creative</th>
              {FIELDS.map((f) => <th key={f.key} className="px-3 py-3 font-medium">{f.label}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r, i) => (
              <tr key={r.creativeId}>
                <td className="max-w-56 truncate px-5 py-2.5">{r.label}</td>
                {FIELDS.map((f) => (
                  <td key={f.key} className="px-3 py-2">
                    <input inputMode="decimal" value={r[f.key]} onChange={(e) => set(i, f.key, e.target.value)} placeholder="–"
                      className="h-9 w-24 rounded-lg border border-line bg-surface-2 px-2.5 tabular-nums outline-none transition placeholder:text-faint focus:border-accent/60" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {state === "error" && <p className="border-t border-line px-5 py-3 text-sm text-bad">Couldn&apos;t save. Check the numbers.</p>}
    </section>
  );
}
