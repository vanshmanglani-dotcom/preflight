import { NewTestForm } from "@/components/NewTestForm";
import { AUDIENCE_PRESETS } from "@/lib/audiences";

export const dynamic = "force-dynamic";

export default function NewTestPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">New test</h1>
        <p className="text-neutral-600">Upload the variants you want to compare. Same audience, same goal.</p>
      </div>
      <NewTestForm blobEnabled={Boolean(process.env.BLOB_READ_WRITE_TOKEN)} presets={AUDIENCE_PRESETS.map(({ id, label }) => ({ id, label }))} />
    </div>
  );
}
