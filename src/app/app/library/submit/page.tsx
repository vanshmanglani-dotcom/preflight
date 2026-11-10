import Link from "next/link";
import { requireViewer } from "@/lib/auth";
import { CATEGORIES, parseAdLibraryUrl } from "@/lib/library";
import { isAllowedMediaUrl } from "@/lib/remoteMedia";
import { SubmitAdForm } from "@/components/library/SubmitAdForm";

export const metadata = { title: "Submit an ad · Preflight" };

/** "Started running on 12 Oct 2025" / "Oct 12, 2025" → "2025-10-12" (or "" if it can't be read). */
function toIsoDate(raw?: string) {
  if (!raw) return "";
  // Keep just the date part: "12 Oct 2025" or "Oct 12, 2025"
  const m = raw.replace(/(\d)(st|nd|rd|th)/, "$1").match(/\d{1,2} [A-Za-z]{3,9},? \d{4}|[A-Za-z]{3,9} \d{1,2},? \d{4}/);
  if (!m) return "";
  const d = new Date(m[0].replace(",", ""));
  if (Number.isNaN(d.getTime()) || d > new Date() || d.getFullYear() < 2010) return "";
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10);
}

type SP = { adLibraryUrl?: string; media?: string; started?: string; active?: string; brand?: string };

export default async function SubmitPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireViewer();
  const sp = await searchParams;
  const link = sp.adLibraryUrl ? parseAdLibraryUrl(sp.adLibraryUrl) : null;
  const initial = {
    adLibraryUrl: link?.url ?? "",
    remoteMediaUrl: sp.media && isAllowedMediaUrl(sp.media) ? sp.media : "",
    remoteMediaKind: sp.media && /\.mp4|video/i.test(sp.media) ? ("video" as const) : ("image" as const),
    startedOn: toIsoDate(sp.started),
    stillActive: sp.active === "1",
    brand: (sp.brand ?? "").slice(0, 80),
  };
  const captured = Boolean(initial.adLibraryUrl || initial.remoteMediaUrl);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <p className="text-sm text-muted">Community library</p>
        <h1 className="mt-1 font-serif text-5xl leading-none tracking-tight">Submit an <span className="italic">ad</span></h1>
        <p className="mt-2 text-sm text-muted">
          {captured
            ? "Captured from the Meta Ad Library. Check the details, say why it's good, and send it for review."
            : <>Share an ad you think is good. Tip: the <Link href="/app/library/save-tool" className="text-fg underline underline-offset-4">Save to Preflight button</Link> grabs the video straight from the Ad Library.</>}
        </p>
      </header>
      <SubmitAdForm categories={[...CATEGORIES]} initial={initial} />
    </div>
  );
}
