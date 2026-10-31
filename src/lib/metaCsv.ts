/** Parse a Meta Ads Manager export (CSV) and match its rows to a test's creatives by ad name. */

export type MetaRow = { name: string; impressions: number | null; hookRate: number | null; ctr: number | null; roas: number | null; spend: number | null };

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    if (q) {
      if (ch === '"' && text.charAt(i + 1) === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text.charAt(i + 1) === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

const num = (s: string | undefined) => {
  if (s == null) return null;
  const n = Number(s.replace(/[₹$,%\s]/g, ""));
  return Number.isFinite(n) && s.trim() !== "" ? n : null;
};
const r2 = (n: number) => Math.round(n * 100) / 100;

export function readMetaExport(text: string): MetaRow[] {
  const [header, ...body] = parseCsv(text.replace(/^﻿/, ""));
  if (!header) return [];
  const h = header.map((c) => c.trim().toLowerCase());
  const find = (...tests: ((c: string) => boolean)[]) => {
    for (const t of tests) { const i = h.findIndex(t); if (i >= 0) return i; }
    return -1;
  };
  const iName = find((c) => c === "ad name", (c) => c.includes("ad name"), (c) => c === "name");
  if (iName < 0) throw new Error("Couldn't find an \"Ad name\" column. Export at the ad level in Ads Manager.");
  const iImp = find((c) => c === "impressions", (c) => c.startsWith("impressions"));
  const iPlays = find((c) => c.includes("3-second video plays"), (c) => c.includes("3-second"), (c) => c.includes("video plays at 3"));
  const iCtr = find((c) => c.startsWith("ctr (link"), (c) => c.startsWith("ctr"));
  const iClicks = find((c) => c === "link clicks", (c) => c.startsWith("link clicks"), (c) => c.startsWith("clicks (all)"));
  const iSpend = find((c) => c.startsWith("amount spent"));
  const iRoas = find((c) => c.includes("purchase roas"), (c) => c.includes("roas"));
  const col = (r: string[], i: number) => (i >= 0 ? r.at(i) : undefined);

  return body.map((r) => {
    const imp = num(col(r, iImp));
    const plays = num(col(r, iPlays));
    const clicks = num(col(r, iClicks));
    const ctrCol = num(col(r, iCtr));
    return {
      name: (col(r, iName) ?? "").trim(),
      impressions: imp,
      hookRate: imp && plays != null ? r2((plays / imp) * 100) : null,
      ctr: ctrCol != null ? r2(ctrCol) : imp && clicks != null ? r2((clicks / imp) * 100) : null,
      roas: num(col(r, iRoas)),
      spend: num(col(r, iSpend)),
    };
  }).filter((r) => r.name && !/^total|^results from/i.test(r.name));
}

const norm = (s: string) => s.toLowerCase().replace(/\.[a-z0-9]{2,4}$/, "").replace(/[^a-z0-9]+/g, " ").trim();
const tokens = (s: string) => new Set(norm(s).split(" ").filter(Boolean));

function similarity(a: string, b: string) {
  const na = norm(a), nb = norm(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  if (na.includes(nb) || nb.includes(na)) return 0.85;
  const ta = tokens(a), tb = tokens(b);
  const shared = [...ta].filter((t) => tb.has(t)).length;
  return shared / Math.max(ta.size, tb.size);
}

/** Best one-to-one matches between creatives and Meta rows (greedy by similarity, threshold 0.5). */
export function matchRows(labels: { id: string; label: string }[], rows: MetaRow[]) {
  const pairs = labels.flatMap((l) => rows.map((r, j) => ({ id: l.id, j, s: similarity(l.label, r.name) }))).filter((p) => p.s >= 0.5).sort((a, b) => b.s - a.s);
  const usedC = new Set<string>(), usedR = new Set<number>(), out = new Map<string, MetaRow>();
  for (const p of pairs) {
    if (usedC.has(p.id) || usedR.has(p.j)) continue;
    usedC.add(p.id); usedR.add(p.j); out.set(p.id, rows.at(p.j)!);
  }
  return out;
}
