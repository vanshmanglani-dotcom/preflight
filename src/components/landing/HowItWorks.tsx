"use client";

import { useEffect, useRef, useState } from "react";
import { Scope, type ScopeMode } from "./Scope";
import { Cassette } from "./Cassette";

const STEPS: { title: string; meta: [string, string]; body: string; mode: ScopeMode; readout: string }[] = [
  {
    title: "Feed it the tapes.",
    meta: ["Step 01", "Under a minute"],
    body: "Drop in the two to thirty videos or images you're choosing between. Pick the goal (stop the scroll, clicks or purchases) and who you're selling to.",
    mode: "pulse",
    readout: "SIGNAL IN · 4 CREATIVES",
  },
  {
    title: "Your audience watches.",
    meta: ["Step 02", "One to three minutes"],
    body: "A panel of specific, varied viewers meets every ad second by second, sound on. Each one decides when to stop, when to swipe and whether they'd click or buy, and tells you why.",
    mode: "decay",
    readout: "SIMULATING · 8 VIEWERS",
  },
  {
    title: "Launch the winner.",
    meta: ["Step 03", "Before you spend"],
    body: "Get a ranked leaderboard, the exact second each ad loses people, and fixes your creative team can act on. Then put money behind the one that holds attention.",
    mode: "winner",
    readout: "LOCKED · AD_01 HOLDS 3S",
  },
];

/** Sticky instrument on the left; steps scroll on the right and drive what the scope shows. */
export function HowItWorks() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.i))),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);
  const s = STEPS[active];

  return (
    <div className="grid gap-16 lg:grid-cols-[0.9fr_1.1fr]">
      <div className="lg:sticky lg:top-[18vh] lg:h-[64vh]">
        <div className="relative mx-auto max-w-md">
          <div className="spot absolute -inset-16 -z-10 opacity-90" />
          <div className="relative flex items-end justify-center gap-5">
            <Scope mode={s.mode} label="PF SCOPE" className="w-[68%]" />
            <Cassette className="mb-2 w-[34%] -rotate-6" label={active === 2 ? "AD_01 · WINNER" : "AD_01 · FINAL_v3"} />
          </div>
          <div className="wood relative mt-[-6px] h-5 rounded-md shadow-[0_18px_30px_-10px_rgb(0_0_0/0.9)]" />
          <div className="lcd mx-auto mt-6 w-fit px-4 py-2">{s.readout}</div>
        </div>
      </div>

      <div className="space-y-[28vh] py-[6vh] lg:py-[18vh]">
        {STEPS.map((st, i) => (
          <div key={st.title} ref={(el) => { refs.current[i] = el; }} data-i={i}
            className={`transition-all duration-700 ${active === i ? "opacity-100" : "opacity-30 blur-[1px]"}`}>
            <h3 className="font-serif text-5xl leading-none tracking-tight sm:text-6xl">{st.title}</h3>
            <p className="mt-4 flex items-center gap-3 text-sm text-muted">{st.meta[0]}<span className="size-1 rounded-full bg-faint" />{st.meta[1]}</p>
            <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-fg/85">{st.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
