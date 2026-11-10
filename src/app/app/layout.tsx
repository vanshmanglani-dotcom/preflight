import { Suspense } from "react";
import { requireViewer } from "@/lib/auth";
import { listBrands, listTests } from "@/lib/queries";
import { Sidebar } from "@/components/shell/Sidebar";
import { CommandPalette } from "@/components/shell/CommandPalette";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireViewer();
  const [brands, tests] = await Promise.all([
    listBrands(viewer.workspace.id),
    listTests(viewer.workspace.id, { limit: 30 }),
  ]);
  return (
    <div className="min-h-screen">
      <Suspense>
        <Sidebar workspace={viewer.workspace.name} user={viewer.user} brands={brands} isAdmin={viewer.isAdmin} />
      </Suspense>
      <CommandPalette tests={tests.map((t) => ({ id: t.id, name: t.name, brand: t.brand.name }))} brands={brands} />
      <main className="md:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">{children}</div>
      </main>
    </div>
  );
}
