import { NewTestForm } from "@/components/NewTestForm";
import { AUDIENCE_PRESETS } from "@/lib/audiences";
import { requireViewer } from "@/lib/auth";
import { listBrands } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function NewTestPage() {
  const viewer = await requireViewer();
  const brands = await listBrands(viewer.workspace.id);
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="animate-fade-up">
        <p className="text-sm text-muted">New test</p>
        <h1 className="mt-1 font-serif text-5xl leading-none tracking-tight sm:text-6xl">Which of these will <span className="italic">win?</span></h1>
        <p className="mt-2 text-muted">Upload the variants you&apos;re deciding between. Every one is judged by the same simulated audience.</p>
      </header>
      <NewTestForm
        blobEnabled={Boolean(process.env.BLOB_READ_WRITE_TOKEN)}
        presets={AUDIENCE_PRESETS.map(({ id, label, description }) => ({ id, label, description }))}
        brands={brands.map((b) => b.name)}
      />
    </div>
  );
}
