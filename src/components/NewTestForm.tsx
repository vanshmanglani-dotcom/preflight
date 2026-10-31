"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { ArrowRight, Film, ImageIcon, Loader2, MousePointerClick, ShoppingBag, Sparkles, UploadCloud, X, Zap } from "lucide-react";
import { cx } from "./ui";

const GOALS = [
  { id: "thumbstop", label: "Stop the scroll", hint: "Hook rate & watch time", icon: Zap },
  { id: "clicks", label: "Get clicks", hint: "CTR", icon: MousePointerClick },
  { id: "purchases", label: "Drive purchases", hint: "ROAS", icon: ShoppingBag },
];

const field = "h-11 w-full rounded-lg border border-line-strong bg-surface px-3.5 text-sm outline-none transition placeholder:text-faint focus:border-accent/60 focus:ring-4 focus:ring-accent/10";

function Preview({ file }: { file: File }) {
  const url = useMemo(() => URL.createObjectURL(file), [file]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  return file.type.startsWith("video/")
    ? <video src={url} muted playsInline className="size-full object-cover" />
    // eslint-disable-next-line @next/next/no-img-element
    : <img src={url} alt="" className="size-full object-cover" />;
}

export function NewTestForm({ presets, blobEnabled, brands }: {
  presets: { id: string; label: string; description: string }[];
  blobEnabled: boolean;
  brands: string[];
}) {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [goal, setGoal] = useState("thumbstop");
  const [preset, setPreset] = useState(presets[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; label: string } | null>(null);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const ok = Array.from(list).filter((f) => f.type.startsWith("video/") || f.type.startsWith("image/"));
    setFiles((prev) => [...prev, ...ok].slice(0, 30));
  };

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (files.length < 2) return setError("Add at least 2 creatives to compare.");
    const form = new FormData(e.currentTarget);
    form.delete("files");
    form.set("goal", goal);
    form.set("audiencePreset", preset);
    setBusy(true);
    try {
      let res: Response;
      if (blobEnabled) {
        const uploaded = [];
        for (const [i, f] of files.entries()) {
          setProgress({ done: i, label: `Uploading ${f.name}` });
          const blob = await upload(`creatives/${f.name}`, f, {
            access: "public", handleUploadUrl: "/api/upload", contentType: f.type, multipart: f.size > 20 * 1024 * 1024,
          });
          uploaded.push({ url: blob.url, name: f.name, type: f.type });
        }
        setProgress({ done: files.length, label: "Assembling your audience" });
        res = await fetch("/api/tests", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...Object.fromEntries(form.entries()), files: uploaded }),
        });
      } else {
        setProgress({ done: 0, label: "Uploading" });
        files.forEach((f) => form.append("files", f));
        res = await fetch("/api/tests", { method: "POST", body: form });
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Upload failed");
      await fetch(`/api/tests/${data.id}/analyze`, { method: "POST" });
      router.push(`/app/tests/${data.id}`);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setProgress(null);
      setBusy(false);
    }
  }

  const presetInfo = presets.find((p) => p.id === preset);

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <Section n={1} title="Your creatives" sub="2 to 30 videos or images. MP4, MOV, JPG or PNG, up to 200 MB each.">
        <label
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
          className={cx("group relative flex cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl border border-dashed px-6 py-12 text-center transition",
            drag ? "border-accent bg-accent/5" : "border-line-strong bg-surface hover:border-accent/50")}
        >
          <span className="grid size-12 place-items-center rounded-xl bg-surface-3 text-muted transition group-hover:bg-accent/12 group-hover:text-accent"><UploadCloud className="size-6" /></span>
          <span className="font-medium">Drop creatives here <span className="text-muted">or click to browse</span></span>
          <input type="file" name="files" multiple accept="video/*,image/*" className="hidden" onChange={(e) => addFiles(e.target.files)} />
        </label>
        {files.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5">
            {files.map((f, i) => (
              <div key={`${f.name}-${i}`} className="group relative animate-fade-up overflow-hidden rounded-xl border border-line bg-surface-2">
                <div className="aspect-[4/5]"><Preview file={f} /></div>
                <div className="flex items-center gap-1.5 px-2 py-1.5 text-[11px] text-muted">
                  {f.type.startsWith("video/") ? <Film className="size-3 shrink-0" /> : <ImageIcon className="size-3 shrink-0" />}
                  <span className="truncate">{f.name}</span>
                </div>
                <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`}
                  className="absolute top-1.5 right-1.5 rounded-full bg-black/70 p-1 text-white opacity-0 transition group-hover:opacity-100"><X className="size-3" /></button>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section n={2} title="What should they do?" sub="Preflight weighs each viewer's reaction toward this goal.">
        <div className="grid gap-3 sm:grid-cols-3">
          {GOALS.map((g) => (
            <button type="button" key={g.id} onClick={() => setGoal(g.id)}
              className={cx("rounded-xl border p-4 text-left transition", goal === g.id ? "border-accent/60 bg-accent/5 ring-4 ring-accent/10" : "border-line bg-surface hover:border-line-strong")}>
              <g.icon className={cx("size-5", goal === g.id ? "text-accent" : "text-muted")} />
              <p className="mt-3 font-medium">{g.label}</p>
              <p className="text-xs text-muted">{g.hint}</p>
            </button>
          ))}
        </div>
      </Section>

      <Section n={3} title="Who are you selling to?" sub="We build a panel of realistic viewers from this audience.">
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button type="button" key={p.id} onClick={() => setPreset(p.id)}
              className={cx("rounded-full border px-3.5 py-1.5 text-sm transition", preset === p.id ? "border-accent/60 bg-accent/10 text-fg" : "border-line text-muted hover:border-line-strong hover:text-fg")}>
              {p.label}
            </button>
          ))}
          <button type="button" onClick={() => setPreset("")}
            className={cx("rounded-full border px-3.5 py-1.5 text-sm transition", preset === "" ? "border-accent/60 bg-accent/10 text-fg" : "border-line text-muted hover:border-line-strong hover:text-fg")}>
            Custom
          </button>
        </div>
        {presetInfo && <p className="mt-3 text-sm text-muted">{presetInfo.description}</p>}
        <textarea name="audienceDescription" rows={2} required={preset === ""}
          placeholder={preset === "" ? "Describe your audience, e.g. 'skincare buyers in Bengaluru who already use actives'" : "Optional: add detail to sharpen the panel"}
          className={cx(field, "mt-3 h-auto py-3")} />
      </Section>

      <Section n={4} title="Name it" sub="So you can find it later.">
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="name" required placeholder="e.g. Diwali sale hooks" className={field} />
          <input name="brandName" required placeholder="Brand" list="brand-list" defaultValue={brands[0]} className={field} />
          <datalist id="brand-list">{brands.map((b) => <option key={b} value={b} />)}</datalist>
        </div>
      </Section>

      {error && <p className="rounded-xl border border-bad/30 bg-bad/10 px-4 py-3 text-sm text-bad">{error}</p>}

      <div className="sticky bottom-4 z-10 rounded-2xl border border-line-strong bg-surface/90 p-3 backdrop-blur">
        {busy && progress ? (
          <div className="flex items-center gap-3 px-2 py-1.5">
            <Loader2 className="size-4 animate-spin text-accent" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{progress.label}</p>
              <div className="mt-1.5 h-1 rounded-full bg-surface-3">
                <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${Math.max(5, (progress.done / Math.max(1, files.length)) * 100)}%` }} />
              </div>
            </div>
          </div>
        ) : (
          <button disabled={busy} className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent font-semibold text-accent-ink transition hover:brightness-110 disabled:opacity-50">
            <Sparkles className="size-4" />
            {files.length >= 2 ? `Predict the winner of ${files.length} creatives` : "Add at least 2 creatives"}
            <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
          </button>
        )}
      </div>
    </form>
  );
}

function Section({ n, title, sub, children }: { n: number; title: string; sub: string; children: React.ReactNode }) {
  return (
    <section className="animate-fade-up" style={{ animationDelay: `${n * 0.05}s` }}>
      <div className="mb-4 flex items-baseline gap-3">
        <span className="font-mono text-xs text-accent">0{n}</span>
        <div>
          <h2 className="font-semibold">{title}</h2>
          <p className="text-sm text-muted">{sub}</p>
        </div>
      </div>
      {children}
    </section>
  );
}
