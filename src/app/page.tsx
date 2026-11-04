import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getViewer } from "@/lib/auth";
import { Logo } from "@/components/ui";
import { FloatingNav } from "@/components/landing/FloatingNav";
import { Reveal, RiseWords } from "@/components/landing/Reveal";
import { Crt } from "@/components/landing/Crt";
import { Phone } from "@/components/landing/Phone";
import { Cassette } from "@/components/landing/Cassette";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Pegboard } from "@/components/landing/Pegboard";
import { Receipt } from "@/components/landing/Receipt";
import { Console } from "@/components/landing/Console";

export default async function Landing() {
  const viewer = await getViewer();
  const cta = viewer ? { href: "/app", label: "Open app" } : { href: "/signup", label: "Get started" };

  return (
    <div className="overflow-x-clip bg-bg">
      <FloatingNav />

      <header className="fixed top-6 right-6 z-50 flex items-center gap-2">
        <Link href="/" className="mr-2 lg:hidden"><Logo /></Link>
        {!viewer && <Link href="/login" className="rounded-xl border border-line bg-bg/60 px-4 py-2 text-sm text-muted backdrop-blur-xl transition hover:text-fg">Log in</Link>}
        <Link href={cta.href} className="inline-flex items-center gap-2 rounded-xl bg-fg px-4 py-2 text-sm font-semibold text-bg transition hover:bg-white">
          {cta.label} <ArrowRight className="size-4" />
        </Link>
      </header>

      {/* ---------- HERO ---------- */}
      <section id="home" className="relative flex min-h-[100svh] flex-col items-center px-5 pt-28 sm:pt-32">
        <div className="spot pointer-events-none absolute top-[8%] left-1/2 h-[95vh] w-[120vw] max-w-[1400px] -translate-x-1/2" />
        <h1 className="relative z-10 text-center font-serif text-[clamp(3.4rem,10vw,8.5rem)] leading-[0.92] tracking-[-0.02em]">
          <RiseWords text="Know which ad wins" start={0.1} /><br />
          <RiseWords text="before you spend." italic={["spend"]} start={0.45} />
        </h1>

        {/* desk scene */}
        <div className="relative z-10 mt-12 w-full max-w-5xl animate-fade-up sm:mt-16" style={{ animationDelay: "0.9s" }}>
          <div className="flex items-end justify-center gap-[3%]">
            <Phone className="hidden w-[15%] translate-y-[-2%] -rotate-[4deg] sm:block" />
            <Crt className="w-[86%] sm:w-[52%]" />
            <Cassette className="hidden w-[19%] rotate-[5deg] sm:block" />
          </div>
          <div className="wood relative h-[clamp(14px,2.4vw,28px)] w-full rounded-[6px] shadow-[0_30px_50px_-10px_rgb(0_0_0/0.95),inset_0_1px_0_rgb(255_255_255/0.15)]" />
          <div className="mx-auto h-3 w-[96%] rounded-b-md bg-[#2a160c]" />
        </div>

        <Reveal className="relative z-10 mx-auto mt-20 max-w-4xl pb-24 text-center">
          <p className="font-serif text-[clamp(1.6rem,3.2vw,2.6rem)] leading-tight">
            Preflight is a focus group that lives in your browser.<br className="hidden sm:block" />
            <span className="text-fg/60"> Realistic viewers watch every second of every ad, so you only pay to run the ones that </span><span className="italic">work.</span>
          </p>
        </Reveal>
      </section>

      {/* ---------- HOW ---------- */}
      <section id="how" className="relative scroll-mt-10 px-5 py-24">
        <div className="mx-auto max-w-6xl">
          <Reveal as="h2" className="text-center font-serif text-[clamp(3rem,7vw,6rem)] leading-none tracking-tight">How it <span className="italic">works</span></Reveal>
          <div className="mt-20"><HowItWorks /></div>
        </div>
      </section>

      {/* ---------- PANEL ---------- */}
      <section id="panel" className="relative scroll-mt-10 px-5 py-32">
        <div className="mx-auto grid max-w-6xl items-center gap-16 lg:grid-cols-[1.15fr_0.85fr]">
          <Pegboard />
          <div>
            <Reveal as="h2" className="font-serif text-[clamp(3rem,6vw,5.2rem)] leading-[0.95] tracking-tight">Meet the people <span className="italic">scrolling</span> past you.</Reveal>
            <Reveal delay={0.1}>
              <p className="mt-6 text-[17px] leading-relaxed text-fg/80">
                Not &ldquo;women 25-34&rdquo;. Specific people: a skeptic in Pune who swipes in a second, a student in Indore who only stops for trends, a parent in Hyderabad who needs to see the product early.
              </p>
              <p className="mt-4 text-[17px] leading-relaxed text-muted">
                They switch between Hindi and English mid-sentence, scroll Reels on 4G, and pay on COD. Each audience gets its own saved panel, so every test for it is judged by the same people.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------- PROOF ---------- */}
      <section id="proof" className="relative scroll-mt-10 px-5 py-32">
        <div className="mx-auto grid max-w-6xl items-center gap-16 lg:grid-cols-2">
          <div>
            <Reveal as="h2" className="font-serif text-[clamp(3rem,6vw,5.2rem)] leading-[0.95] tracking-tight">Accuracy is <span className="italic">printed</span>, not promised.</Reveal>
            <Reveal delay={0.1}>
              <p className="mt-6 text-[17px] leading-relaxed text-fg/80">
                Anyone can ask an AI what it thinks of an ad. Preflight checks itself. After your ads run, add the real numbers and every test prints a reality check: did it call the winner, and how close was the order?
              </p>
              <p className="mt-4 text-[17px] leading-relaxed text-muted">Every number comes with a range, and two ads are only ranked apart when their ranges don&apos;t overlap. Next, real results will feed back in to tune predictions for your category.</p>
              <Link href={cta.href} className="mt-8 inline-flex items-center gap-2 rounded-lg border border-fg/80 px-4 py-2.5 text-sm font-medium transition hover:bg-fg hover:text-bg">
                Run your first reality check <ArrowRight className="size-4" />
              </Link>
            </Reveal>
          </div>
          <Reveal delay={0.15}><Receipt /></Reveal>
        </div>
      </section>

      {/* ---------- START / CONSOLE ---------- */}
      <section id="start" className="relative scroll-mt-10 px-3 pt-40 pb-6 sm:px-5">
        <div className="spot-floor pointer-events-none absolute inset-x-0 bottom-0 h-[80%]" />
        <div className="relative mx-auto max-w-6xl">
          <Reveal as="h2" className="mb-14 text-center font-serif text-[clamp(3rem,8vw,7rem)] leading-[0.9] tracking-tight">Stop paying<br />to find <span className="italic">out.</span></Reveal>
          <Reveal delay={0.1}><Console cta={cta} /></Reveal>
          <p className="mt-6 flex flex-wrap justify-between gap-2 px-2 text-xs text-faint">
            <span>© {new Date().getFullYear()} Preflight · <Link href="/privacy" className="hover:text-fg">Privacy</Link> · <Link href="/terms" className="hover:text-fg">Terms</Link></span>
            <span>Predictions are estimates, not guarantees. Sample screens are illustrative.</span>
          </p>
        </div>
      </section>
    </div>
  );
}
