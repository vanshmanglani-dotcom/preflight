import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { isAllowedMediaUrl, rehostRemoteMedia } from "@/lib/remoteMedia";
import { getViewer } from "@/lib/auth";
import {
  MAX_PENDING_PER_USER, SUBMISSIONS_PER_DAY, Submission, findDuplicate, parseAdLibraryUrl, submissionLimits,
} from "@/lib/library";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Submit an ad to the community library. It waits for an admin before anyone else sees it. */
export async function POST(req: Request) {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Please log in again" }, { status: 401 });

  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const parsed = Submission.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the form" }, { status: 400 });
  const s = parsed.data;

  const link = s.adLibraryUrl ? parseAdLibraryUrl(s.adLibraryUrl) : null;
  if (s.adLibraryUrl && !link) {
    return NextResponse.json({ error: "That isn't a Meta Ad Library link. It should look like facebook.com/ads/library/?id=123…" }, { status: 400 });
  }
  if (s.remoteMediaUrl && !isAllowedMediaUrl(s.remoteMediaUrl)) {
    return NextResponse.json({ error: "That media link isn't from Meta's Ad Library." }, { status: 400 });
  }
  if (!link && !s.media && !s.remoteMediaUrl) return NextResponse.json({ error: "Add an Ad Library link, upload the ad, or both." }, { status: 400 });
  if (s.startedOn && new Date(`${s.startedOn}T00:00:00Z`) > new Date()) {
    return NextResponse.json({ error: "The start date can't be in the future." }, { status: 400 });
  }

  const limits = await submissionLimits(viewer.user.id);
  if (!viewer.isAdmin && limits.today >= SUBMISSIONS_PER_DAY) {
    return NextResponse.json({ error: `You've submitted ${SUBMISSIONS_PER_DAY} ads in the last 24 hours. Try again tomorrow.` }, { status: 429 });
  }
  if (!viewer.isAdmin && limits.pending >= MAX_PENDING_PER_USER) {
    return NextResponse.json({ error: `You have ${MAX_PENDING_PER_USER} ads waiting for review. Wait for some to be reviewed first.` }, { status: 429 });
  }
  const dup = link ? await findDuplicate(link.id) : null;
  if (dup && (dup.mediaUrl || (!s.media && !s.remoteMediaUrl))) {
    return NextResponse.json({ error: dup.status === "approved" ? "This ad is already in the library." : "Someone already submitted this ad. It's waiting for review." }, { status: 409 });
  }

  // Captured from the Ad Library page: keep a permanent copy now, before Meta's link expires
  let media = s.media ?? null;
  if (!media && s.remoteMediaUrl) {
    try {
      media = await rehostRemoteMedia(s.remoteMediaUrl);
    } catch (e) {
      return NextResponse.json({ error: (e as Error).message }, { status: 422 });
    }
  }
  const mediaFields = media ? {
    mediaUrl: media.url,
    mediaType: media.type.startsWith("video/") ? "video" : "image",
    mimeType: media.type,
  } : {};

  // Already in the library without a file: just add the file to it
  if (dup && media) {
    await db.update(schema.libraryAds).set(mediaFields).where(eq(schema.libraryAds.id, dup.id));
    return NextResponse.json({ id: dup.id, status: dup.status, attached: true }, { status: 200 });
  }

  const [row] = await db.insert(schema.libraryAds).values({
    submittedBy: viewer.user.id,
    brand: s.brand,
    category: s.category,
    why: s.why,
    adLibraryUrl: link?.url ?? null,
    adLibraryId: link?.id ?? null,
    mediaUrl: null, mediaType: null, mimeType: null,
    ...mediaFields,
    startedOn: s.startedOn || null,
    stillActive: s.stillActive ?? null,
  }).returning({ id: schema.libraryAds.id });

  return NextResponse.json({ id: row.id, status: "pending" }, { status: 201 });
}
