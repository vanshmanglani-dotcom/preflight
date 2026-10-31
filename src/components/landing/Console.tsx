import Link from "next/link";
import { ArrowUp, ArrowRight } from "lucide-react";
import { Scope } from "./Scope";

/** Footer device: keycap buttons, LCD status, speaker grille and a live scope. */
export function Console({ cta }: { cta: { href: string; label: string } }) {
  return (
    <div className="plastic-dark relative rounded-[28px] p-4 shadow-[0_-10px_60px_-10px_rgb(92_255_157/0.25),0_40px_80px_-20px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.1)] sm:p-6">
      <div className="grid items-center gap-6 lg:grid-cols-[auto_1fr_auto]">
        <div className="space-y-4">
          <div className="lcd flex items-center justify-between gap-6 px-4 py-2.5">
            <span>Now onboarding beta brands</span>
            <span className="size-1.5 animate-pulse-soft rounded-full bg-phosphor shadow-[0_0_8px_var(--color-phosphor)]" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Link href={cta.href} className="key key-green col-span-2">{cta.label}<ArrowRight className="size-4" /></Link>
            <Link href="/login" className="key">Log in</Link>
            <a href="#how" className="key key-cream">How</a>
            <a href="#panel" className="key key-pink">Panel</a>
            <a href="#home" className="key key-blue" aria-label="Back to top"><ArrowUp className="size-4" /></a>
          </div>
        </div>
        <div className="grille hidden h-full min-h-40 lg:block" />
        <Scope mode="sine" label="PF SCOPE" className="mx-auto w-48 sm:w-56" />
      </div>
    </div>
  );
}
