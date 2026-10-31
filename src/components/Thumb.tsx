import { Film, ImageIcon } from "lucide-react";
import { cx } from "./ui";

/** Small preview of a creative (first frame for video). */
export function Thumb({ url, mediaType, className }: { url?: string | null; mediaType?: "video" | "image" | null; className?: string }) {
  if (!url) {
    return <div className={cx("grid place-items-center bg-surface-3 text-faint", className)}><ImageIcon className="size-5" /></div>;
  }
  return (
    <div className={cx("relative overflow-hidden bg-surface-3", className)}>
      {mediaType === "video" ? (
        <>
          <video src={`${url}#t=0.5`} muted playsInline preload="metadata" className="size-full object-cover" />
          <span className="absolute right-1.5 bottom-1.5 rounded bg-black/60 p-1 text-white"><Film className="size-3" /></span>
        </>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="size-full object-cover" />
      )}
    </div>
  );
}
