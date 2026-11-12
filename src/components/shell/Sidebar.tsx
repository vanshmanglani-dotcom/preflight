"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { FlaskConical, Gavel, LayoutGrid, Library, LogOut, Menu, Plus, Search, Shield, X } from "lucide-react";
import { Kbd, Logo, cx } from "@/components/ui";
import { logOut } from "@/app/(auth)/actions";

type Props = {
  workspace: string;
  user: { name: string; email: string };
  brands: { id: string; name: string }[];
  isAdmin?: boolean;
};

export function Sidebar({ workspace, user, brands, isAdmin }: Props) {
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname, params]);

  const brandParam = params.get("brand");
  const nav = [
    { href: "/app", label: "Overview", icon: LayoutGrid, active: pathname === "/app" },
    { href: "/app/tests", label: "Tests", icon: FlaskConical, active: pathname.startsWith("/app/tests") && pathname !== "/app/tests/new" && !brandParam },
    { href: "/app/library", label: "Ad library", icon: Library, active: pathname.startsWith("/app/library") },
    { href: "/app/judge", label: "Judge", icon: Gavel, active: pathname.startsWith("/app/judge") },
    ...(isAdmin ? [{ href: "/app/admin", label: "Admin", icon: Shield, active: pathname.startsWith("/app/admin") }] : []),
  ];
  const initials = user.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  const body = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 pt-5 pb-4">
        <Link href="/app"><Logo /></Link>
        <button className="text-muted md:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="size-5" /></button>
      </div>
      <div className="px-3">
        <p className="truncate px-2 pb-3 text-xs text-faint">{workspace}</p>
        <button
          onClick={() => window.dispatchEvent(new Event("open-command"))}
          className="mb-2 flex h-9 w-full items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 text-sm text-muted transition hover:border-line-strong hover:text-fg"
        >
          <Search className="size-4" /> Search
          <span className="ml-auto"><Kbd>⌘K</Kbd></span>
        </button>
        <Link href="/app/tests/new" className="flex h-9 w-full items-center gap-2 rounded-lg bg-accent px-3 text-sm font-semibold text-accent-ink transition hover:brightness-110">
          <Plus className="size-4" /> New test
        </Link>
      </div>

      <nav className="mt-6 space-y-0.5 px-3">
        {nav.map((n) => (
          <Link key={n.href} href={n.href}
            className={cx("flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition", n.active ? "bg-surface-3 text-fg" : "text-muted hover:bg-surface-2 hover:text-fg")}>
            <n.icon className="size-4" />{n.label}{n.active && <span className="ml-auto size-1.5 rounded-full bg-phosphor shadow-[0_0_8px_var(--color-phosphor)]" />}
          </Link>
        ))}
      </nav>

      <div className="mt-6 min-h-0 flex-1 overflow-y-auto px-3 scrollbar-thin">
        <p className="px-2.5 pb-2 text-[11px] font-medium uppercase tracking-wider text-faint">Brands</p>
        {brands.length === 0 && <p className="px-2.5 text-xs text-faint">Brands appear here after your first test.</p>}
        {brands.map((b) => (
          <Link key={b.id} href={`/app/tests?brand=${b.id}`}
            className={cx("flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-sm transition", brandParam === b.id ? "bg-surface-3 text-fg" : "text-muted hover:bg-surface-2 hover:text-fg")}>
            <span className="grid size-5 place-items-center rounded-md bg-surface-3 text-[10px] font-semibold text-fg">{b.name[0]?.toUpperCase()}</span>
            <span className="truncate">{b.name}</span>
          </Link>
        ))}
      </div>

      <div className="border-t border-line p-3">
        <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent to-teal-400 text-xs font-bold text-accent-ink">{initials}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-faint">{user.email}</p>
          </div>
          <form action={logOut}>
            <button className="rounded-md p-1.5 text-faint transition hover:bg-surface-3 hover:text-fg" aria-label="Log out" title="Log out"><LogOut className="size-4" /></button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-bg/80 px-4 backdrop-blur md:hidden">
        <Link href="/app"><Logo /></Link>
        <button onClick={() => setOpen(true)} className="text-muted" aria-label="Open menu"><Menu className="size-5" /></button>
      </div>
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-line bg-surface md:block">{body}</aside>
      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-line bg-surface">{body}</aside>
        </div>
      )}
    </>
  );
}
