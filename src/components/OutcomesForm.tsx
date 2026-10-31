"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, FileUp, Loader2 } from "lucide-react";
import { matchRows, readMetaExport } from "@/lib/metaCsv";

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
  const [note, setNote] = useState<string | null>(null);

  async function importCsv(file: File | undefined) {
    if (!file) return;
    try {
      const metaRows = readMetaExport(await file.text());
      const matches = matchRows(rows.map((r) => ({ id: r.creativeId, label: r.label })), metaRows);
      const s = (v: number | null) => (v == null ? "" : String(v));
      setRows(rows.map((r) => {
        const m = matches.get(r.creativeId);
        return m ? { ...r, hookRate: s(m.hookRate) || r.hookRate, ctr: s(m.ctr) || r.ctr, roas: s(m.roas) || r.roas, spend: s(m.spend) || r.spend } : r;
      }));
      setState("idle");
      setNote(`Matched ${matches.size} of ${rows.length} creatives from ${metaRows.length} ads. Check the numbers, then save.`);
    } catch (e) {
      setNote((e as Error).message);
    }
  }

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
          <p className="text-xs text-muted">Type them in, or export an ad-level report from Meta Ads Manager (with impressions, 3-second video plays, link clicks, spend, purchase ROAS) and import it.</p>
        </div>
        <div className="flex items-center gap-2">
        <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-line-strong bg-surface-2 px-3 text-sm transition hover:bg-surface-3">
          <FileUp className="size-4" /> Import Meta CSV
          <input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => importCsv(e.target.files?.[0])} />
        </label>
        <button onClick={save} disabled={state === "saving"}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink transition hover:brightness-110 disabled:opacity-50">
          {state === "saving" ? <Loader2 className="size-4 animate-spin" /> : state === "saved" ? <Check className="size-4" /> : null}
          {state === "saved" ? "Saved" : "Save results"}
        </button>
        </div>
      </div>
      {note && <p className="border-b border-line px-5 py-2.5 text-xs text-muted">{note}</p>}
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
