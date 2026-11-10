import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getViewer } from "@/lib/auth";

export const runtime = "nodejs";

/** Issues short-lived tokens so the browser uploads creatives straight to Vercel Blob (bypasses the 4.5 MB function body limit). */
export async function POST(req: Request) {
  const body = (await req.json()) as HandleUploadBody;
  if (body.type === "blob.generate-client-token" && !(await getViewer())) {
    return NextResponse.json({ error: "Please log in again" }, { status: 401 });
  }
  try {
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        // Only our own folders; anything else is refused
        const folder = pathname.split("/")[0];
        if (folder !== "creatives" && folder !== "library") throw new Error("Upload path not allowed");
        return {
          allowedContentTypes: ["video/*", "image/*"],
          maximumSizeInBytes: (folder === "library" ? 100 : 200) * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
    });
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
