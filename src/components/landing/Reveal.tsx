"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Fades + un-blurs its children the first time they scroll into view. */
export function Reveal({ children, className = "", delay = 0, as: Tag = "div" }: { children: ReactNode; className?: string; delay?: number; as?: "div" | "section" | "li" | "p" | "h2" }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add("in"); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // @ts-expect-error polymorphic ref
  return <Tag ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}s` }}>{children}</Tag>;
}

/** Splits a line into words that blur-rise in sequence. */
export function RiseWords({ text, className = "", start = 0, italic = [] as string[] }: { text: string; className?: string; start?: number; italic?: string[] }) {
  return (
    <span className={className}>
      {text.split(" ").map((w, i) => (
        <span key={i} className={`inline-block animate-rise ${italic.includes(w.replace(/[.,]/g, "")) ? "italic" : ""}`} style={{ animationDelay: `${start + i * 0.08}s` }}>
          {w}{i < text.split(" ").length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}
