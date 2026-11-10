import "server-only";
import { randomUUID } from "node:crypto";
import { put } from "@vercel/blob";

const MAX_BYTES = 100 * 1024 * 1024;
/** Only Meta's own media CDNs. Anything else is refused, so this can't be used to reach other servers. */
const ALLOWED = /(^|\.)(fbcdn\.net|cdninstagram\.com)$/i;

export function isAllowedMediaUrl(raw: string) {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && ALLOWED.test(u.hostname);
  } catch {
    return false;
  }
}

/**
 * Downloads an ad's video or image from Meta's CDN and stores a permanent copy in Blob.
 * Meta's links are signed and expire within days, so this has to happen right away.
 */
export async function rehostRemoteMedia(raw: string): Promise<{ url: string; type: string }> {
  if (!isAllowedMediaUrl(raw)) throw new Error("That media link isn't from Meta's Ad Library.");
  let url = raw;
  let res: Response | null = null;
  // Follow redirects ourselves so every hop is checked
  for (let hop = 0; hop < 4; hop++) {
    res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(30_000), headers: { "user-agent": "Mozilla/5.0 PreflightLibrary/1.0" } });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      url = new URL(res.headers.get("location")!, url).toString();
      if (!isAllowedMediaUrl(url)) throw new Error("The media link redirected somewhere unexpected.");
      continue;
    }
    break;
  }
  if (!res || !res.ok) throw new Error("Couldn't download the ad. The link may have expired. Open the ad again and click Save to Preflight.");
  const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (!/^(video|image)\//.test(type)) throw new Error("That link isn't a video or image.");
  const declared = Number(res.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES) throw new Error("That ad's file is over 100 MB.");

  // Read with a hard cap even if the server didn't say how big it is
  const reader = res.body!.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) { await reader.cancel(); throw new Error("That ad's file is over 100 MB."); }
    chunks.push(value);
  }
  if (size === 0) throw new Error("The downloaded file was empty.");
  const ext = type.startsWith("video/") ? (type.split("/")[1] === "quicktime" ? "mov" : "mp4") : (type.split("/")[1] === "png" ? "png" : type.split("/")[1] === "webp" ? "webp" : "jpg");
  const blob = await put(`library/meta-${randomUUID()}.${ext}`, Buffer.concat(chunks), { access: "public", contentType: type });
  return { url: blob.url, type };
}
