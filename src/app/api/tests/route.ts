import { NextResponse } from "next/server";
import { and, count, eq, gt } from "drizzle-orm";
import { TESTS_PER_HOUR } from "@/lib/method";
import { z } from "zod";
import { db, schema } from "@/db";
import { saveUpload } from "@/lib/storage";
import { getViewer } from "@/lib/auth";

export const runtime = "nodejs";

const Fields = z.object({
  name: z.string().trim().min(1, "Give the test a name"),
  brandName: z.string().trim().min(1, "Brand name is required"),
  category: z.string().trim().optional(),
  goal: z.enum(["thumbstop", "clicks", "purchases"]),
  audiencePreset: z.string().optional(),
  audienceDescription: z.string().trim().optional(),
});

const BlobFile = z.object({
  url: z.string().url().refine((u) => new URL(u).hostname.endsWith(".blob.vercel-storage.com"), "Not a Blob URL"),
  name: z.string().min(1),
  type: z.string().regex(/^(video|image)\//, "Only videos and images"),
});

const MAX_FILES = 30;
const MAX_BYTES = 200 * 1024 * 1024;

type NewCreative = { label: string; mediaType: "video" | "image"; mimeType: string; fileUrl?: string; file?: File };

/**
 * Creates a test. Two ways in:
 * - JSON with Vercel Blob URLs (production: the browser already uploaded the files)
 * - multipart form with the files themselves (local dev without Blob: saved to ./uploads)
 */
export async function POST(req: Request) {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Please log in again" }, { status: 401 });
  const [{ n }] = await db.select({ n: count() }).from(schema.tests)
    .innerJoin(schema.brands, eq(schema.brands.id, schema.tests.brandId))
    .where(and(eq(schema.brands.workspaceId, viewer.workspace.id), gt(schema.tests.createdAt, new Date(Date.now() - 3600_000))));
  if (n >= TESTS_PER_HOUR) {
    return NextResponse.json({ error: `You've started ${TESTS_PER_HOUR} tests in the last hour. Try again shortly.` }, { status: 429 });
  }
  let fields: unknown;
  let incoming: NewCreative[];

  if (req.headers.get("content-type")?.includes("application/json")) {
    const body = await req.json();
    fields = body;
    const files = z.array(BlobFile).safeParse(body.files);
    if (!files.success) return NextResponse.json({ error: files.error.issues[0]?.message ?? "Invalid files" }, { status: 400 });
    incoming = files.data.map((f) => ({
      label: f.name.replace(/\.[^.]+$/, ""),
      mediaType: f.type.startsWith("video/") ? "video" : "image",
      mimeType: f.type,
      fileUrl: f.url,
    }));
  } else {
    const form = await req.formData();
    fields = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string"));
    const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
    const bad = files.find((f) => !(f.type.startsWith("video/") || f.type.startsWith("image/")) || f.size > MAX_BYTES);
    if (bad) return NextResponse.json({ error: `${bad.name}: only videos/images under 200 MB` }, { status: 400 });
    incoming = files.map((f) => ({
      label: f.name.replace(/\.[^.]+$/, ""),
      mediaType: f.type.startsWith("video/") ? "video" : "image",
      mimeType: f.type,
      file: f,
    }));
  }

  const parsed = Fields.safeParse(fields);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid form" }, { status: 400 });
  if (incoming.length < 2) return NextResponse.json({ error: "Upload at least 2 creatives to compare" }, { status: 400 });
  if (incoming.length > MAX_FILES) return NextResponse.json({ error: `Up to ${MAX_FILES} creatives per test` }, { status: 400 });

  const f = parsed.data;
  let [brand] = await db.select().from(schema.brands)
    .where(and(eq(schema.brands.name, f.brandName), eq(schema.brands.workspaceId, viewer.workspace.id)));
  if (!brand) {
    [brand] = await db.insert(schema.brands).values({ name: f.brandName, category: f.category || null, workspaceId: viewer.workspace.id }).returning();
  }
  const [test] = await db.insert(schema.tests).values({
    brandId: brand.id,
    name: f.name,
    goal: f.goal,
    audience: { preset: f.audiencePreset || undefined, description: f.audienceDescription || undefined },
  }).returning();

  for (const c of incoming) {
    const localPath = c.file ? await saveUpload(test.id, c.file) : null;
    const [row] = await db.insert(schema.creatives).values({
      testId: test.id,
      label: c.label,
      fileUrl: c.fileUrl ?? "pending",
      mediaType: c.mediaType,
      mimeType: c.mimeType,
      localPath,
    }).returning();
    if (!c.fileUrl) {
      await db.update(schema.creatives).set({ fileUrl: `/api/media/${row.id}` }).where(eq(schema.creatives.id, row.id));
    }
  }
  return NextResponse.json({ id: test.id });
}
