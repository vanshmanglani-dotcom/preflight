import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

const BTN = {
  primary: "bg-accent text-accent-ink hover:brightness-110 shadow-[0_0_0_1px_rgb(200_255_77/0.4),0_8px_24px_-8px_rgb(200_255_77/0.5)]",
  secondary: "bg-surface-2 text-fg border border-line-strong hover:bg-surface-3",
  ghost: "text-muted hover:text-fg hover:bg-surface-2",
  danger: "bg-bad/10 text-bad border border-bad/30 hover:bg-bad/20",
} as const;
const SIZE = { sm: "h-8 px-3 text-[13px] gap-1.5", md: "h-10 px-4 text-sm gap-2", lg: "h-12 px-6 text-[15px] gap-2" } as const;

type BtnProps = { variant?: keyof typeof BTN; size?: keyof typeof SIZE };

export function Button({ variant = "primary", size = "md", className, ...p }: BtnProps & ComponentProps<"button">) {
  return (
    <button
      className={cx("inline-flex items-center justify-center rounded-lg font-medium transition-all duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40", BTN[variant], SIZE[size], className)}
      {...p}
    />
  );
}

export function ButtonLink({ variant = "primary", size = "md", className, ...p }: BtnProps & ComponentProps<typeof Link>) {
  return (
    <Link
      className={cx("inline-flex items-center justify-center rounded-lg font-medium transition-all duration-150 active:scale-[0.98]", BTN[variant], SIZE[size], className)}
      {...p}
    />
  );
}

export function Card({ className, ...p }: ComponentProps<"div">) {
  return <div className={cx("rounded-2xl border border-line bg-surface", className)} {...p} />;
}

const PILL = {
  neutral: "bg-surface-3 text-muted",
  accent: "bg-accent/12 text-accent ring-1 ring-accent/25",
  good: "bg-good/10 text-good ring-1 ring-good/20",
  warn: "bg-warn/10 text-warn ring-1 ring-warn/20",
  bad: "bg-bad/10 text-bad ring-1 ring-bad/20",
} as const;
export function Pill({ tone = "neutral", className, children }: { tone?: keyof typeof PILL; className?: string; children: ReactNode }) {
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium", PILL[tone], className)}>{children}</span>;
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-line-strong bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-muted">{children}</kbd>;
}

/** Circular 0-100 score. */
export function ScoreRing({ value, size = 56, stroke = 5, tone = "accent" }: { value: number; size?: number; stroke?: number; tone?: "accent" | "good" | "warn" | "bad" | "muted" }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  const color = { accent: "var(--color-accent)", good: "var(--color-good)", warn: "var(--color-warn)", bad: "var(--color-bad)", muted: "var(--color-faint)" }[tone];
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} style={{ transition: "stroke-dashoffset 1s cubic-bezier(.22,1,.36,1)" }} />
      </svg>
      <span className="absolute font-semibold tabular-nums" style={{ fontSize: size * 0.3 }}>{Math.round(v)}</span>
    </div>
  );
}

export function StatTile({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between text-[13px] text-muted">{label}{icon}</div>
      <div className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">{value}</div>
      {hint && <div className="mt-1 text-xs text-faint">{hint}</div>}
    </Card>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
        <rect x="1" y="1" width="22" height="22" rx="7" fill="var(--color-accent)" />
        <path d="M6 15.5 L10 11 L13 13.5 L18 7.5" fill="none" stroke="var(--color-accent-ink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Preflight
    </span>
  );
}

export function scoreTone(score: number): "good" | "warn" | "bad" {
  return score >= 50 ? "good" : score >= 25 ? "warn" : "bad";
}
