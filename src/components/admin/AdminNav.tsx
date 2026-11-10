import Link from "next/link";
import { cx } from "@/components/ui";

const TABS = [
  ["/app/admin", "Overview"],
  ["/app/admin/library", "Library review"],
  ["/app/admin/users", "Users"],
  ["/app/admin/tests", "Tests"],
] as const;

export function AdminNav({ active, pending }: { active: string; pending?: number }) {
  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-muted">Admin</p>
        <h1 className="mt-1 font-serif text-5xl leading-none tracking-tight">Control <span className="italic">room</span></h1>
      </div>
      <nav className="flex flex-wrap gap-1 border-b border-line">
        {TABS.map(([href, label]) => (
          <Link key={href} href={href}
            className={cx("-mb-px border-b-2 px-3 py-2 text-sm", active === href ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg")}>
            {label}{href === "/app/admin/library" && pending ? <span className="ml-1.5 rounded-full bg-warn/15 px-1.5 text-xs text-warn">{pending}</span> : null}
          </Link>
        ))}
      </nav>
    </div>
  );
}
