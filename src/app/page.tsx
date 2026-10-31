import Link from "next/link";
import { ArrowRight, Eye, Languages, LineChart, Repeat, ShieldCheck, Upload, Users, Wallet } from "lucide-react";
import { getViewer } from "@/lib/auth";
import { ButtonLink, Logo } from "@/components/ui";
import { HeroDemo } from "@/components/landing/HeroDemo";

export default async function Landing() {
  const viewer = await getViewer();
  const cta = viewer ? { href: "/app", label: "Open Preflight" } : { href: "/signup", label: "Start predicting free" };

  return (
    <div className="overflow-x-hidden">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-line bg-bg/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/"><Logo /></Link>
          <nav className="hidden items-center gap-8 text-sm text-muted md:flex">
            <a href="#how" className="hover:text-fg">How it works</a>
            <a href="#loop" className="hover:text-fg">Why it gets better</a>
            <a href="#india" className="hover:text-fg">Built for India</a>
          </nav>
          <div className="flex items-center gap-2">
            {!viewer && <ButtonLink href="/login" variant="ghost" size="sm">Log in</ButtonLink>}
            <ButtonLink href={cta.href} size="sm">{viewer ? "Open app" : "Get started"}</ButtonLink>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative pt-36 pb-24 sm:pt-44">
        <div className="glow absolute inset-0" />
        <div className="grid-lines absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-5 text-center">
          <p className="mx-auto inline-flex animate-fade-up items-center gap-2 rounded-full border border-line-strong bg-surface/80 px-3 py-1 text-xs text-muted">
            <span className="size-1.5 rounded-full bg-accent" /> Creative testing, before the spend
          </p>
          <h1 className="mx-auto mt-6 max-w-4xl animate-fade-up text-5xl font-semibold tracking-[-0.035em] text-balance sm:text-7xl" style={{ animationDelay: ".05s" }}>
            Know which ad wins <span className="bg-gradient-to-r from-accent to-emerald-300 bg-clip-text text-transparent">before you spend.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl animate-fade-up text-lg text-muted text-balance" style={{ animationDelay: ".1s" }}>
            Preflight puts every creative in front of a panel of realistic simulated viewers, second by second, and tells you which one to launch, which to kill, and exactly what to fix.
          </p>
          <div className="mt-10 flex animate-fade-up flex-wrap items-center justify-center gap-3" style={{ animationDelay: ".15s" }}>
            <ButtonLink href={cta.href} size="lg">{cta.label} <ArrowRight className="size-4" /></ButtonLink>
            <ButtonLink href="#how" size="lg" variant="secondary">See how it works</ButtonLink>
          </div>
          <div className="mt-20 animate-fade-up" style={{ animationDelay: ".25s" }}><HeroDemo /></div>
        </div>
      </section>

      {/* Problem */}
      <section className="border-y border-line bg-surface/40 py-24">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl">Most ads lose. <span className="text-muted">You only find out after you&apos;ve paid for it.</span></h2>
          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3">
            {[
              { icon: Wallet, t: "Testing burns budget", b: "Every losing variant needs real spend before you can judge it. Most variants in a test lose." },
              { icon: Repeat, t: "Winners fade fast", b: "Creative fatigue means a steady stream of new ads, and a new round of paid guesswork each time." },
              { icon: Eye, t: "Gut feel decides", b: "Which ads go live is usually a founder's or marketer's opinion. Opinions don't scale." },
            ].map((x) => (
              <div key={x.t} className="bg-bg p-7">
                <x.icon className="size-5 text-muted" />
                <p className="mt-5 font-medium">{x.t}</p>
                <p className="mt-2 text-sm text-muted">{x.b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-20 py-28">
        <div className="mx-auto max-w-6xl px-5">
          <p className="font-mono text-xs text-accent">HOW IT WORKS</p>
          <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">From upload to a decision in minutes.</h2>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              { icon: Upload, n: "01", t: "Upload your variants", b: "Drop in the videos or images you're choosing between, and pick who you're selling to." },
              { icon: Users, n: "02", t: "Your audience watches", b: "A panel of specific, varied viewers reacts to every second: when they stop, when they swipe, whether they'd click or buy." },
              { icon: LineChart, n: "03", t: "Launch the winner", b: "Get a ranked leaderboard, the exact second each ad loses people, and concrete fixes your creative team can act on." },
            ].map((s) => (
              <div key={s.n} className="group rounded-2xl border border-line bg-surface p-7 transition hover:border-line-strong">
                <div className="flex items-center justify-between">
                  <span className="grid size-10 place-items-center rounded-xl bg-accent/10 text-accent"><s.icon className="size-5" /></span>
                  <span className="font-mono text-xs text-faint">{s.n}</span>
                </div>
                <p className="mt-8 text-lg font-medium">{s.t}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Loop */}
      <section id="loop" className="scroll-mt-20 border-y border-line bg-surface/40 py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-16 px-5 lg:grid-cols-2">
          <div>
            <p className="font-mono text-xs text-accent">WHY IT GETS BETTER</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Every campaign makes the next prediction sharper.</h2>
            <p className="mt-5 text-muted">
              Anyone can ask an AI what it thinks of an ad. Preflight checks itself. After your ads run, add the real results and see whether it called the winner. Over time, those results teach it what actually performs for your category and your audience.
            </p>
            <div className="mt-8 flex items-start gap-3 rounded-2xl border border-line bg-bg p-5 text-sm text-muted">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-accent" />
              Accuracy is shown, not claimed. Each test has a reality check that compares the prediction with what happened.
            </div>
          </div>
          <LoopDiagram />
        </div>
      </section>

      {/* India */}
      <section id="india" className="scroll-mt-20 py-28">
        <div className="mx-auto max-w-6xl px-5">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr]">
            <div>
              <p className="font-mono text-xs text-accent">BUILT FOR INDIA</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Your audience isn&apos;t a generic American shopper.</h2>
              <p className="mt-5 text-muted">Preflight&apos;s viewers scroll Reels in Lucknow and Bengaluru, switch between Hindi and English mid-sentence, and pay on COD. It hears your Hinglish voiceover the way they do.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { icon: Languages, t: "Hindi, Hinglish, regional", b: "Voiceovers and on-screen text are understood in the language your viewers actually speak." },
                { icon: Users, t: "Metro to tier-2", b: "Panels span cities, incomes and attitudes, including skeptics who rarely stop for ads." },
                { icon: Eye, t: "Second-by-second", b: "Videos are watched with audio, so slow intros and late product reveals get caught." },
                { icon: Wallet, t: "Rupee-wise", b: "Cut losers before they cost you, and put spend behind the creatives most likely to work." },
              ].map((x) => (
                <div key={x.t} className="rounded-2xl border border-line bg-surface p-6">
                  <x.icon className="size-5 text-accent" />
                  <p className="mt-4 font-medium">{x.t}</p>
                  <p className="mt-1.5 text-sm text-muted">{x.b}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-28">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl border border-accent/25 bg-surface px-6 py-20 text-center">
          <div className="glow absolute inset-0" />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">Stop paying to find out.</h2>
            <p className="mx-auto mt-4 max-w-xl text-muted">Run your next creative test through Preflight first. Start with ads you&apos;ve already run and see if it picks the winner.</p>
            <ButtonLink href={cta.href} size="lg" className="mt-8">{cta.label} <ArrowRight className="size-4" /></ButtonLink>
          </div>
        </div>
      </section>

      <footer className="border-t border-line py-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 text-sm text-faint">
          <Logo className="text-fg" />
          <p>© {new Date().getFullYear()} Preflight. Predictions are estimates, not guarantees.</p>
        </div>
      </footer>
    </div>
  );
}

function LoopDiagram() {
  const steps = [
    { t: "Predict", b: "Rank creatives before spend" },
    { t: "Launch", b: "Run the winners as usual" },
    { t: "Measure", b: "Real CTR, hook rate, ROAS" },
    { t: "Calibrate", b: "The model learns what worked" },
  ];
  const pos = ["left-1/2 top-0 -translate-x-1/2", "right-0 top-1/2 -translate-y-1/2", "left-1/2 bottom-0 -translate-x-1/2", "left-0 top-1/2 -translate-y-1/2"];
  return (
    <div className="relative mx-auto aspect-square w-full max-w-md">
      <svg viewBox="0 0 400 400" className="absolute inset-0 size-full">
        <defs><marker id="loop-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--color-accent)" /></marker></defs>
        <circle cx="200" cy="200" r="140" fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth="1" />
        <circle cx="200" cy="200" r="140" fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeDasharray="60 820" strokeLinecap="round" markerEnd="url(#loop-a)">
          <animateTransform attributeName="transform" type="rotate" from="0 200 200" to="360 200 200" dur="8s" repeatCount="indefinite" />
        </circle>
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <div className="text-center"><p className="text-4xl font-semibold tabular-nums text-accent">∞</p><p className="text-xs text-muted">every test</p></div>
      </div>
      {steps.map((s, i) => (
        <div key={s.t} className={`absolute w-40 rounded-xl border border-line-strong bg-bg p-3 text-center ${pos[i]}`}>
          <p className="text-sm font-semibold">{s.t}</p>
          <p className="text-xs text-muted">{s.b}</p>
        </div>
      ))}
    </div>
  );
}
