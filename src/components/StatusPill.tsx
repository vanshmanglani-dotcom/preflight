const STYLES: Record<string, string> = {
  draft: "bg-neutral-100 text-neutral-600",
  processing: "bg-amber-50 text-amber-700",
  ready: "bg-emerald-50 text-emerald-700",
  failed: "bg-red-50 text-red-700",
};
const LABELS: Record<string, string> = { draft: "Not run", processing: "Running", ready: "Ready", failed: "Failed" };

export function StatusPill({ status }: { status: string }) {
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${STYLES[status] ?? STYLES.draft}`}>
      {LABELS[status] ?? status}
    </span>
  );
}
