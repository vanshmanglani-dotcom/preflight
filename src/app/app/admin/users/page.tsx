import { requireAdmin } from "@/lib/auth";
import { adminStats, allUsers } from "@/lib/adminQueries";
import { AdminNav } from "@/components/admin/AdminNav";
import { ActionButton } from "@/components/admin/ActionButton";
import { Card, Pill } from "@/components/ui";
import { setDisabled, setRole } from "../actions";

export const dynamic = "force-dynamic";

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await requireAdmin();
  const { q } = await searchParams;
  const [list, s] = await Promise.all([allUsers(q), adminStats()]);

  return (
    <div className="space-y-6">
      <AdminNav active="/app/admin/users" pending={s.library.pending} />
      <form className="flex gap-2" action="/app/admin/users">
        <input name="q" defaultValue={q} placeholder="Search name, email or workspace" maxLength={80}
          className="h-9 w-72 rounded-lg border border-line-strong bg-surface px-3 text-sm outline-none focus:border-accent/60" />
        <button className="h-9 rounded-lg border border-line-strong px-3 text-sm text-muted hover:text-fg">Search</button>
      </form>
      <Card className="divide-y divide-line">
        {list.length === 0 && <p className="px-5 py-10 text-center text-sm text-muted">No users found.</p>}
        {list.map((u) => (
          <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
            <div className="min-w-0">
              <p className="font-medium">{u.name} {u.role === "admin" && <Pill tone="accent">admin</Pill>} {u.disabledAt && <Pill tone="bad">disabled</Pill>}</p>
              <p className="truncate text-xs text-muted">{u.email} · {u.workspace} · {u.tests} tests · {[u.google && "Google", u.password && "password"].filter(Boolean).join(" + ") || "no login"}</p>
            </div>
            {u.id !== me.user.id && (
              <div className="flex flex-wrap gap-2">
                <ActionButton label={u.role === "admin" ? "Remove admin" : "Make admin"} action={setRole.bind(null, u.id, u.role === "admin" ? "member" : "admin")}
                  confirm={u.role === "admin" ? `Remove admin access from ${u.name}?` : `Give ${u.name} full admin access?`} />
                <ActionButton label={u.disabledAt ? "Enable" : "Disable"} variant={u.disabledAt ? "secondary" : "danger"}
                  action={setDisabled.bind(null, u.id, !u.disabledAt)} confirm={u.disabledAt ? undefined : `Disable ${u.name}? They'll be signed out everywhere.`} />
              </div>
            )}
          </div>
        ))}
      </Card>
    </div>
  );
}
