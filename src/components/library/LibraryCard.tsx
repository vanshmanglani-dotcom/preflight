import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Card, Pill } from "@/components/ui";

export type LibraryItem = {
  id: string;
  brand: string;
  category: string;
  why: string;
  adLibraryUrl: string | null;
  mediaUrl: string | null;
  mediaType: string | null;
  days: number | null;
  stillActive: boolean | null;
  judgement?: { id: string; overall: number | null; verdict: string | null } | null;
};

const VERDICT_TONE = { "Scale it": "good", "Worth testing": "accent", "Needs work": "warn", "Kill it": "bad" } as const;

/** One ad on the community board. */
export function LibraryCard({ ad, footer }: { ad: LibraryItem; footer?: React.ReactNode }) {
  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="aspect-[4/5] bg-surface-3">
        {ad.mediaUrl ? (
          ad.mediaType === "video" ? (
            <video src={ad.mediaUrl} controls muted playsInline preload="metadata" className="size-full object-cover" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ad.mediaUrl} alt={`${ad.brand} ad`} className="size-full object-cover" loading="lazy" />
          )
        ) : (
          <div className="relative grid size-full place-items-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_120%,rgb(92_255_157/0.18),transparent_60%)] p-6 text-center">
            <div className="space-y-4">
              <p className="font-serif text-4xl leading-none">{ad.brand}</p>
              {ad.adLibraryUrl ? (
                <a href={ad.adLibraryUrl} target="_blank" rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-2 rounded-lg border border-line-strong bg-surface-2 px-4 py-2 text-sm hover:border-accent/50">
                  Watch in Ad Library <ExternalLink className="size-3.5" />
                </a>
              ) : <p className="text-sm text-muted">No preview yet</p>}
            </div>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">{ad.brand}</p>
            <p className="truncate text-xs text-muted">{ad.category}</p>
          </div>
          {ad.days != null && (
            <Pill tone={ad.days >= 60 ? "good" : ad.days >= 21 ? "accent" : "neutral"}>
              {ad.days}d{ad.stillActive ? " · live" : ""}
            </Pill>
          )}
        </div>
        {ad.judgement?.overall != null && (
          <Link href={`/app/judge/${ad.judgement.id}`} className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2 text-sm hover:bg-surface-3">
            <span className="text-muted">Preflight judge</span>
            <span className="flex items-center gap-2">
              <span className="font-semibold tabular-nums">{ad.judgement.overall}</span>
              <Pill tone={VERDICT_TONE[ad.judgement.verdict as keyof typeof VERDICT_TONE] ?? "neutral"}>{ad.judgement.verdict}</Pill>
            </span>
          </Link>
        )}
        <p className="text-sm leading-relaxed text-fg/85">{ad.why}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          {ad.adLibraryUrl ? (
            <a href={ad.adLibraryUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-xs text-muted hover:text-fg">
              Ad Library <ExternalLink className="size-3" />
            </a>
          ) : <span />}
          {footer}
        </div>
      </div>
    </Card>
  );
}
