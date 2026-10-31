import Link from "next/link";
import { ArrowRight, Eye, FlaskConical, Layers, Target, Upload, Users, LineChart } from "lucide-react";
import { requireViewer } from "@/lib/auth";
import { listTests, workspaceStats } from "@/lib/queries";
import { ButtonLink, Card, StatTile } from "@/components/ui";
import { TestCard } from "@/components/TestCard";

export const dynamic = "force-dynamic";

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()));
  return h < 5 ? "Working late" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}
const fmt = (n: number) => new Intl.NumberFormat("en-IN", { notation: n >= 10000 ? "compact" : "standard" }).format(n);

export default async function Overview() {
  const viewer = await requireViewer();
  const [stats, tests] = await Promise.all([workspaceStats(viewer.workspace.id), listTests(viewer.workspace.id, { limit: 6 })]);
  const first = viewer.user.name.split(" ")[0];

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4 animate-fade-up">
        <div>
          <p className="text-sm text-muted">{viewer.workspace.name}</p>
          <h1 className="mt-1 font-serif text-5xl leading-none tracking-tight sm:text-6xl">{greeting()}, <span className="italic">{first}.</span></h1>
        </div>
        <ButtonLink href="/app/tests/new" size="lg"><Upload className="size-4" />Predict new creatives</ButtonLink>
      </header>

      {stats.tests === 0 ? <Onboarding /> : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile label="Tests run" value={fmt(stats.tests)} icon={<FlaskConical className="size-4" />} />
            <StatTile label="Creatives scored" value={fmt(stats.creatives)} icon={<Layers className="size-4" />} />
            <StatTile label="Simulated views" value={fmt(stats.simulatedViews)} hint="Viewer reactions modelled" icon={<Eye className="size-4" />} />
            <StatTile
              label="Winner hit rate"
              value={stats.hitRate ? `${Math.round((stats.hitRate.hits / stats.hitRate.total) * 100)}%` : "–"}
              hint={stats.hitRate ? `Real winner in our top 3 in ${stats.hitRate.hits} of ${stats.hitRate.total} tests` : "Add real results to a test to measure accuracy"}
              icon={<Target className="size-4" />}
            />
          </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-3xl tracking-tight">Recent <span className="italic">tests</span></h2>
              <Link href="/app/tests" className="flex items-center gap-1 text-sm text-muted hover:text-fg">View all <ArrowRight className="size-3.5" /></Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {tests.map((t, i) => <TestCard key={t.id} t={t} i={i} />)}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Onboarding() {
  const steps = [
    { icon: Upload, title: "Upload your variants", body: "Drop 2 to 30 videos or images you're deciding between. Same audience, same goal." },
    { icon: Users, title: "We simulate your audience", body: "A panel of realistic Indian viewers watches each ad second by second and decides whether to stop, click or buy." },
    { icon: LineChart, title: "Check it against reality", body: "After the ads run, add real results. Preflight shows how accurate it was and gets better with every test." },
  ];
  return (
    <Card className="relative overflow-hidden p-8 sm:p-10 animate-fade-up">
      <div className="glow absolute inset-0" />
      <div className="relative">
        <p className="text-sm font-medium text-accent">Your workspace is ready</p>
        <h2 className="mt-2 max-w-xl font-serif text-4xl leading-tight tracking-tight">Run your first test. The best one uses ads you&apos;ve already run.</h2>
        <p className="mt-3 max-w-xl text-muted">Upload past creatives where you know the winner. If Preflight picks it, you&apos;ll know you can trust it with the next launch.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {steps.map((s, i) => (
            <div key={s.title} className="rounded-xl border border-line bg-bg/60 p-5">
              <div className="flex items-center gap-3">
                <span className="grid size-8 place-items-center rounded-lg bg-accent/12 text-accent"><s.icon className="size-4" /></span>
                <span className="font-mono text-xs text-faint">0{i + 1}</span>
              </div>
              <p className="mt-4 font-medium">{s.title}</p>
              <p className="mt-1 text-sm text-muted">{s.body}</p>
            </div>
          ))}
        </div>
        <ButtonLink href="/app/tests/new" size="lg" className="mt-8">Start your first test <ArrowRight className="size-4" /></ButtonLink>
      </div>
    </Card>
  );
}
