import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { adminStats, libraryQueue } from "@/lib/adminQueries";
import { daysRunning } from "@/lib/library";
import { AdminNav } from "@/components/admin/AdminNav";
import { ActionButton } from "@/components/admin/ActionButton";
import { LibraryCard } from "@/components/library/LibraryCard";
import { Card, cx } from "@/components/ui";
import { approveAd, attachMediaFromUrl, deleteAd, judgeAllLibrary, rejectAd } from "../actions";

export const dynamic = "force-dynamic";
const TABS = ["pending", "approved", "rejected"] as const;

export default async function AdminLibrary({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const { status: raw } = await searchParams;
  const status = (TABS as readonly string[]).includes(raw ?? "") ? raw! : "pending";
  const [rows, s] = await Promise.all([libraryQueue(status), adminStats()]);

  return (
    <div className="space-y-6">
      <AdminNav active="/app/admin/library" pending={s.library.pending} />
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <Link key={t} href={`/app/admin/library?status=${t}`}
            className={cx("rounded-full px-3 py-1 text-sm capitalize", t === status ? "bg-surface-3 text-fg" : "text-muted hover:text-fg")}>
            {t} <span className="text-faint">{s.library[t] ?? 0}</span>
          </Link>
        ))}
        <span className="ml-auto"><ActionButton label="Rate all approved ads" action={judgeAllLibrary} /></span>
      </div>
      {rows.length === 0 ? (
        <Card className="px-6 py-16 text-center text-sm text-muted">{status === "pending" ? "Nothing to review. You're all caught up." : `No ${status} ads.`}</Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map(({ ad, submitter }) => (
            <div key={ad.id} className="space-y-2">
              <LibraryCard ad={{ ...ad, days: daysRunning(ad.startedOn) }} />
              <p className="px-1 text-xs text-muted">From {submitter?.name ?? "a deleted user"}{submitter?.email ? ` (${submitter.email})` : ""}</p>
              {ad.rejectReason && <p className="px-1 text-xs text-bad">Rejected: {ad.rejectReason}</p>}
              <div className="flex flex-wrap gap-2 px-1">
                {status !== "approved" && <ActionButton label="Approve" variant="primary" action={approveAd.bind(null, ad.id)} />}
                {status !== "rejected" && <ActionButton label="Reject" variant="secondary" askReason="Reason (shown to submitter)" action={rejectAd.bind(null, ad.id)} />}
                {!ad.mediaUrl && <ActionButton label="Add video" askReason="Paste the ad's video/image link" action={attachMediaFromUrl.bind(null, ad.id)} />}
                <ActionButton label="Delete" variant="danger" action={deleteAd.bind(null, ad.id)} confirm="Delete this ad and its file permanently?" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
