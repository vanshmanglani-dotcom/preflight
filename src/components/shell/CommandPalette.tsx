"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CornerDownLeft, FlaskConical, LayoutGrid, Plus, Search, Tag } from "lucide-react";
import { cx } from "@/components/ui";

type Item = { id: string; label: string; hint?: string; href: string; icon: typeof Search; group: string };

export function CommandPalette({ tests, brands }: { tests: { id: string; name: string; brand: string }[]; brands: { id: string; name: string }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
      if (e.key === "Escape") setOpen(false);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("open-command", onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("open-command", onOpen); };
  }, []);
  useEffect(() => { if (open) { setQ(""); setI(0); setTimeout(() => inputRef.current?.focus(), 0); } }, [open]);

  const items = useMemo<Item[]>(() => {
    const all: Item[] = [
      { id: "new", label: "New test", hint: "Upload creatives", href: "/app/tests/new", icon: Plus, group: "Actions" },
      { id: "home", label: "Overview", href: "/app", icon: LayoutGrid, group: "Go to" },
      { id: "tests", label: "All tests", href: "/app/tests", icon: FlaskConical, group: "Go to" },
      ...tests.map((t) => ({ id: `t-${t.id}`, label: t.name, hint: t.brand, href: `/app/tests/${t.id}`, icon: FlaskConical, group: "Tests" })),
      ...brands.map((b) => ({ id: `b-${b.id}`, label: b.name, hint: "Brand", href: `/app/tests?brand=${b.id}`, icon: Tag, group: "Brands" })),
    ];
    const s = q.trim().toLowerCase();
    return s ? all.filter((x) => `${x.label} ${x.hint ?? ""}`.toLowerCase().includes(s)) : all.slice(0, 12);
  }, [q, tests, brands]);

  const go = (it?: Item) => { if (!it) return; setOpen(false); router.push(it.href); };

  if (!open) return null;
  let lastGroup = "";
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[14vh]">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <div className="relative w-full max-w-xl animate-fade-up overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-2xl shadow-black/60" role="dialog" aria-label="Command menu">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-4 text-muted" />
          <input
            ref={inputRef} value={q}
            onChange={(e) => { setQ(e.target.value); setI(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setI((n) => Math.min(n + 1, items.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setI((n) => Math.max(n - 1, 0)); }
              if (e.key === "Enter") go(items[i]);
            }}
            placeholder="Search tests, brands, or jump to..."
            className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint"
          />
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2 scrollbar-thin">
          {items.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted">No results for &ldquo;{q}&rdquo;</li>}
          {items.map((it, n) => {
            const header = it.group !== lastGroup ? (lastGroup = it.group) : null;
            return (
              <li key={it.id}>
                {header && <p className="px-3 pt-3 pb-1 text-[11px] font-medium uppercase tracking-wider text-faint">{header}</p>}
                <button
                  onMouseEnter={() => setI(n)} onClick={() => go(it)}
                  className={cx("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm", n === i ? "bg-surface-3 text-fg" : "text-muted")}
                >
                  <it.icon className="size-4 shrink-0" />
                  <span className="truncate">{it.label}</span>
                  {it.hint && <span className="truncate text-xs text-faint">{it.hint}</span>}
                  {n === i && <CornerDownLeft className="ml-auto size-3.5 text-faint" />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
