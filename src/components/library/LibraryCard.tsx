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
};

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
          <div className="grid size-full place-items-center p-6 text-center text-sm text-muted">
            No file uploaded.{ad.adLibraryUrl ? " Open it in the Ad Library." : ""}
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
