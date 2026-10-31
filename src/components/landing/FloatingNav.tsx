"use client";

import { useEffect, useState } from "react";

const ITEMS = [
  { id: "home", label: "Home" },
  { id: "how", label: "How it works" },
  { id: "panel", label: "The panel" },
  { id: "proof", label: "Proof" },
  { id: "start", label: "Get started" },
];

/** Small boxed nav in the corner; a phosphor dot follows the section you're reading. */
export function FloatingNav() {
  const [active, setActive] = useState("home");
  useEffect(() => {
    const els = ITEMS.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <nav className="fixed top-6 left-6 z-50 hidden rounded-2xl border border-line bg-bg/60 px-5 py-4 backdrop-blur-xl lg:block" aria-label="Sections">
      <ul className="space-y-1.5">
        {ITEMS.map((i) => (
          <li key={i.id}>
            <a href={`#${i.id}`} className={`group flex items-center gap-3 text-[15px] transition ${active === i.id ? "text-fg" : "text-muted hover:text-fg"}`}>
              <span className={`size-1.5 rounded-full transition-all duration-500 ${active === i.id ? "bg-phosphor shadow-[0_0_8px_var(--color-phosphor)]" : "bg-transparent"}`} />
              {i.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
