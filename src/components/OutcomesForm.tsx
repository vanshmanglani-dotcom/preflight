"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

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

  const set = (i: number, key: keyof Row, value: string) =>
    setRows(rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  const n = (v: string) => (v.trim() === "" ? null : Number(v));

  async function save() {
    setState("saving");
    const res = await fetch(`/api/tests/${testId}/outcomes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        outcomes: rows.map((r) => ({ creativeId: r.creativeId, hookRate: n(r.hookRate), ctr: n(r.ctr), roas: n(r.roas), spend: n(r.spend) })),
      }),
    });
    setState(res.ok ? "saved" : "error");
    if (res.ok) router.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-left text-neutral-500">
            <tr>
              <th className="px-3 py-2 font-medium">Creative</th>
              {FIELDS.map((f) => <th key={f.key} className="px-3 py-2 font-medium">{f.label}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {rows.map((r, i) => (
              <tr key={r.creativeId}>
                <td className="max-w-48 truncate px-3 py-2">{r.label}</td>
                {FIELDS.map((f) => (
                  <td key={f.key} className="px-3 py-1.5">
                    <input
                      inputMode="decimal"
                      value={r[f.key]}
                      onChange={(e) => set(i, f.key, e.target.value)}
                      className="w-24 rounded-md border border-neutral-200 px-2 py-1 tabular-nums outline-none focus:border-neutral-900"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center gap-3">
        <button onClick={save} disabled={state === "saving"} className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50">
          {state === "saving" ? "Saving..." : "Save results"}
        </button>
        {state === "saved" && <span className="text-sm text-emerald-700">Saved. Accuracy updated above.</span>}
        {state === "error" && <span className="text-sm text-red-700">Couldn&apos;t save. Check the numbers.</span>}
      </div>
    </div>
  );
}
