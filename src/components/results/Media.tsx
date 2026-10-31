"use client";

import { forwardRef } from "react";
import { cx } from "@/components/ui";

export const Media = forwardRef<HTMLVideoElement, { url: string; type: "video" | "image"; className?: string; controls?: boolean; alt?: string }>(
  function Media({ url, type, className, controls = true, alt = "" }, ref) {
    return type === "video" ? (
      <video ref={ref} src={url} controls={controls} playsInline preload="metadata" className={cx("size-full bg-black object-contain", className)} />
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt={alt} className={cx("size-full bg-black object-contain", className)} />
    );
  },
);
