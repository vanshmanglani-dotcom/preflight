import type { CreativeBreakdown, PersonaResult, Persona } from "@/db/schema";
import { AttentionCurve } from "./AttentionCurve";

type Reason = { type: "strength" | "issue"; text: string; atSec?: number; fix?: string };

export function CreativeCard(props: {
  rank: number | null;
  total: number;
  label: string;
  fileUrl: string;
  mediaType: "video" | "image";
  score: number;
  confidence: number;
  hookScore: number | null;
  curve: { t: number; retention: number }[];
  reasons: Reason[];
  breakdown: CreativeBreakdown | null;
  personaResults: PersonaResult[];
  personas: Persona[];
}) {
  const { rank, total } = props;
  const isTop = rank != null && rank <= Math.min(3, Math.ceil(total / 3));
  const isBottom = rank != null && total >= 4 && rank > total - Math.max(1, Math.floor(total / 3));
  const strengths = props.reasons.filter((r) => r.type === "strength");
  const issues = props.reasons.filter((r) => r.type === "issue");
  const personaById = new Map(props.personas.map((p) => [p.id, p]));

  return (
    <article className={`rounded-xl border bg-white ${isTop ? "border-emerald-300" : "border-neutral-200"}`}>
      <div className="grid gap-5 p-5 md:grid-cols-[180px_1fr]">
        <div className="overflow-hidden rounded-lg bg-neutral-100">
          {props.mediaType === "video" ? (
            <video src={props.fileUrl} controls preload="metadata" className="aspect-[9/16] w-full object-cover" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={props.fileUrl} alt={props.label} className="aspect-square w-full object-cover" />
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                {rank != null ? `#${rank} of ${total}` : "Not ranked"}
              </p>
              <h3 className="truncate text-lg font-semibold">{props.label}</h3>
              {isTop && <p className="text-sm font-medium text-emerald-700">Launch this</p>}
              {isBottom && <p className="text-sm font-medium text-red-700">Don&apos;t launch as is</p>}
            </div>
            <dl className="flex gap-5 text-right">
              <div><dt className="text-xs text-neutral-500">Score</dt><dd className="text-2xl font-semibold tabular-nums">{Math.round(props.score)}</dd></div>
              <div><dt className="text-xs text-neutral-500">Hook</dt><dd className="text-2xl font-semibold tabular-nums">{props.hookScore ?? "–"}%</dd></div>
              <div><dt className="text-xs text-neutral-500">Confidence</dt><dd className="text-2xl font-semibold tabular-nums">{Math.round(props.confidence * 100)}%</dd></div>
            </dl>
          </header>

          {props.breakdown && <p className="text-sm text-neutral-700">{props.breakdown.summary}</p>}
          {props.mediaType === "video" && <AttentionCurve points={props.curve} />}

          <div className="grid gap-4 sm:grid-cols-2">
            {strengths.length > 0 && (
              <section>
                <h4 className="mb-1 text-sm font-semibold text-emerald-700">Working</h4>
                <ul className="space-y-1 text-sm text-neutral-700">{strengths.map((s, i) => <li key={i}>{s.text}</li>)}</ul>
              </section>
            )}
            {issues.length > 0 && (
              <section>
                <h4 className="mb-1 text-sm font-semibold text-red-700">Fix</h4>
                <ul className="space-y-2 text-sm text-neutral-700">
                  {issues.map((s, i) => (
                    <li key={i}>
                      {s.atSec != null && <span className="mr-1 font-mono text-xs text-neutral-500">{s.atSec}s</span>}
                      {s.text}
                      {s.fix && <span className="block text-neutral-500">→ {s.fix}</span>}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {props.personaResults.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer font-medium text-neutral-700">How each viewer reacted</summary>
              <ul className="mt-2 space-y-2">
                {props.personaResults.map((r) => {
                  const p = personaById.get(r.personaId);
                  return (
                    <li key={r.personaId} className="rounded-lg bg-neutral-50 px-3 py-2">
                      <p className="font-medium">
                        {p ? `${p.name}, ${p.age}, ${p.city}` : r.personaId}
                        <span className="ml-2 font-normal text-neutral-500">
                          {r.stopsScrolling ? `watched ${r.watchedUntilSec}s` : "scrolled past"} · click {Math.round(r.clickProbability * 100)}%
                        </span>
                      </p>
                      <p className="italic text-neutral-600">&ldquo;{r.reaction}&rdquo;</p>
                      {r.dropOffReason && <p className="text-neutral-500">Lost them: {r.dropOffReason}</p>}
                    </li>
                  );
                })}
              </ul>
            </details>
          )}
        </div>
      </div>
    </article>
  );
}
