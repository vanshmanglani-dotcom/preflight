"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { upload } from "@vercel/blob/client";
import { Loader2, Upload, X } from "lucide-react";
import { Button, Card } from "@/components/ui";

const input = "h-11 w-full rounded-lg border border-line-strong bg-surface px-3.5 text-sm outline-none transition placeholder:text-faint focus:border-accent/60 focus:ring-4 focus:ring-accent/10";
const MAX_MB = 100;

export function SubmitAdForm({ categories }: { categories: string[] }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [why, setWhy] = useState("");

  function pick(f: File | undefined) {
    setError(null);
    if (!f) return;
    if (!/^(video|image)\//.test(f.type)) return setError("Only videos and images can be uploaded.");
    if (f.size > MAX_MB * 1024 * 1024) return setError(`That file is over ${MAX_MB} MB.`);
    setFile(f);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return; // no double submits
    setError(null);
    const form = new FormData(e.currentTarget);
    const adLibraryUrl = String(form.get("adLibraryUrl") ?? "").trim();
    if (!adLibraryUrl && !file) return setError("Add an Ad Library link, upload the ad, or both.");
    try {
      let media: { url: string; type: string } | null = null;
      if (file) {
        setBusy("Uploading");
        const safe = file.name.replace(/[^\w.-]+/g, "-").slice(-80) || "ad";
        const blob = await upload(`library/${safe}`, file, {
          access: "public", handleUploadUrl: "/api/upload", contentType: file.type, multipart: file.size > 20 * 1024 * 1024,
        });
        media = { url: blob.url, type: file.type };
      }
      setBusy("Sending for review");
      const res = await fetch("/api/library", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          brand: form.get("brand"), category: form.get("category"), why,
          adLibraryUrl, media, startedOn: form.get("startedOn") || "", stillActive: form.get("stillActive") === "on",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Couldn't submit. Try again.");
      router.push("/app/library?tab=mine&sent=1");
      router.refresh();
    } catch (err) {
      setError((err as Error).message || "Something went wrong. Try again.");
      setBusy(null);
    }
  }

  return (
    <Card className="p-6">
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm"><span className="text-muted">Brand</span>
            <input name="brand" required maxLength={80} placeholder="e.g. Mamaearth" className={input} />
          </label>
          <label className="space-y-1.5 text-sm"><span className="text-muted">Category</span>
            <select name="category" required defaultValue="" className={input}>
              <option value="" disabled>Choose one</option>
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        </div>

        <label className="block space-y-1.5 text-sm"><span className="text-muted">Meta Ad Library link</span>
          <input name="adLibraryUrl" type="url" maxLength={500} placeholder="https://www.facebook.com/ads/library/?id=…" className={input} />
        </label>

        <div className="space-y-1.5 text-sm">
          <span className="text-muted">The ad itself (video or image, up to {MAX_MB} MB)</span>
          {file ? (
            <div className="flex items-center justify-between rounded-lg border border-line-strong bg-surface-2 px-3.5 py-3">
              <span className="truncate">{file.name}</span>
              <button type="button" onClick={() => setFile(null)} aria-label="Remove file" className="text-muted hover:text-fg"><X className="size-4" /></button>
            </div>
          ) : (
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-line-strong px-4 py-6 text-muted transition hover:border-accent/50 hover:text-fg">
              <Upload className="size-4" /> Choose a file
              <input type="file" accept="video/*,image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
            </label>
          )}
          <p className="text-xs text-faint">Add a link, a file, or both. Only upload ads you&apos;re allowed to share.</p>
        </div>

        <label className="block space-y-1.5 text-sm"><span className="text-muted">Why is it a good ad?</span>
          <textarea value={why} onChange={(e) => setWhy(e.target.value)} required minLength={20} maxLength={600} rows={4}
            placeholder="The hook in the first second, the offer, why it stops the scroll…"
            className="w-full rounded-lg border border-line-strong bg-surface px-3.5 py-3 text-sm outline-none focus:border-accent/60 focus:ring-4 focus:ring-accent/10" />
          <span className="block text-right text-xs text-faint">{why.length}/600</span>
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm"><span className="text-muted">Started running (from the Ad Library)</span>
            <input name="startedOn" type="date" max={new Date().toISOString().slice(0, 10)} className={input} />
          </label>
          <label className="flex items-center gap-2 self-end pb-3 text-sm text-muted">
            <input name="stillActive" type="checkbox" className="size-4 accent-[var(--color-accent)]" /> Still running
          </label>
        </div>

        {error && <p className="rounded-lg border border-bad/30 bg-bad/10 px-3 py-2 text-sm text-bad">{error}</p>}
        <Button type="submit" disabled={!!busy} className="w-full">
          {busy ? <><Loader2 className="size-4 animate-spin" />{busy}</> : "Send for review"}
        </Button>
      </form>
    </Card>
  );
}
