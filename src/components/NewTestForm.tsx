"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";

const GOALS = [
  { id: "thumbstop", label: "Stop the scroll", hint: "Hook rate, watch time" },
  { id: "clicks", label: "Clicks", hint: "CTR" },
  { id: "purchases", label: "Purchases", hint: "ROAS" },
];

const input = "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900";

export function NewTestForm({ presets, blobEnabled }: { presets: { id: string; label: string }[]; blobEnabled: boolean }) {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [goal, setGoal] = useState("thumbstop");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (files.length < 2) return setError("Add at least 2 creatives to compare.");
    const form = new FormData(e.currentTarget);
    form.delete("files");
    form.set("goal", goal);
    setBusy(true);
    try {
      let res: Response;
      if (blobEnabled) {
        // Upload each file straight to Vercel Blob, then create the test with the URLs.
        const uploaded = [];
        for (const [i, f] of files.entries()) {
          setProgress(`Uploading ${i + 1} of ${files.length}: ${f.name}`);
          const blob = await upload(`creatives/${f.name}`, f, {
            access: "public",
            handleUploadUrl: "/api/upload",
            contentType: f.type,
            multipart: f.size > 20 * 1024 * 1024,
          });
          uploaded.push({ url: blob.url, name: f.name, type: f.type });
        }
        setProgress("Starting prediction...");
        res = await fetch("/api/tests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...Object.fromEntries(form.entries()), files: uploaded }),
        });
      } else {
        files.forEach((f) => form.append("files", f));
        res = await fetch("/api/tests", { method: "POST", body: form });
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Upload failed");
      await fetch(`/api/tests/${data.id}/analyze`, { method: "POST" });
      router.push(`/tests/${data.id}`);
    } catch (err) {
      setError((err as Error).message);
      setProgress(null);
      setBusy(false);
    }
  }

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const next = [...files, ...Array.from(list).filter((f) => f.type.startsWith("video/") || f.type.startsWith("image/"))];
    setFiles(next.slice(0, 30));
  };

  return (
    <form onSubmit={onSubmit} className="space-y-6 rounded-xl border border-neutral-200 bg-white p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Test name</span>
          <input name="name" required placeholder="Diwali sale hooks" className={input} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Brand</span>
          <input name="brandName" required placeholder="Brand name" className={input} />
        </label>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">What should these ads do?</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {GOALS.map((g) => (
            <button
              type="button"
              key={g.id}
              onClick={() => setGoal(g.id)}
              className={`rounded-lg border px-3 py-2 text-left text-sm ${goal === g.id ? "border-neutral-900 bg-neutral-50" : "border-neutral-200 hover:border-neutral-400"}`}
            >
              <span className="block font-medium">{g.label}</span>
              <span className="text-neutral-500">{g.hint}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="space-y-2">
        <label className="space-y-1.5 block">
          <span className="text-sm font-medium">Audience</span>
          <select name="audiencePreset" className={input} defaultValue={presets[0]?.id}>
            {presets.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            <option value="">Custom only</option>
          </select>
        </label>
        <textarea
          name="audienceDescription"
          rows={2}
          placeholder="Optional: add detail, e.g. 'skincare buyers who already use actives, mostly in Bengaluru'"
          className={input}
        />
      </div>

      <div className="space-y-2">
        <span className="text-sm font-medium">Creatives</span>
        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }}
          className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-neutral-300 px-4 py-8 text-center hover:border-neutral-500"
        >
          <span className="text-sm font-medium">Drop videos or images here, or click to choose</span>
          <span className="text-xs text-neutral-500">2-30 files · MP4, MOV, JPG, PNG · up to 200 MB each</span>
          <input type="file" name="files" multiple accept="video/*,image/*" className="hidden" onChange={(e) => addFiles(e.target.files)} />
        </label>
        {files.length > 0 && (
          <ul className="divide-y divide-neutral-100 rounded-lg border border-neutral-200 text-sm">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center justify-between px-3 py-2">
                <span className="truncate">{f.name}</span>
                <span className="flex items-center gap-3 text-neutral-500">
                  {(f.size / 1024 / 1024).toFixed(1)} MB
                  <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} className="text-neutral-400 hover:text-neutral-900" aria-label={`Remove ${f.name}`}>
                    ✕
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <button disabled={busy} className="w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50">
        {busy ? progress ?? "Uploading..." : `Predict ${files.length || ""} creatives`}
      </button>
    </form>
  );
}
