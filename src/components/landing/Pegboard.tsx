import { Reveal } from "./Reveal";

const PEOPLE = [
  { name: "Ananya", age: 27, city: "Pune", lang: "English, Hinglish", note: "Skips anything that looks like an ad in the first second.", rot: -3, bg: "#f2a6d8" },
  { name: "Rohit", age: 22, city: "Lucknow", lang: "Hindi-first", note: "Stops for price. Pays on COD. Doesn't trust new brands.", rot: 2, bg: "#ffc857" },
  { name: "Meera", age: 34, city: "Bengaluru", lang: "English, Kannada", note: "Reads ingredients. Watches to the end if it's useful.", rot: -1.5, bg: "#5cff9d" },
  { name: "Kabir", age: 29, city: "Delhi", lang: "Hinglish", note: "Follows creators, ignores brands. Humour gets him.", rot: 3, bg: "#8ba2ff" },
  { name: "Fatima", age: 41, city: "Hyderabad", lang: "Hindi, Urdu, English", note: "Shops for the family. Needs to see the product early.", rot: -2.5, bg: "#ff8a4c" },
  { name: "Arjun", age: 19, city: "Indore", lang: "Hindi", note: "Two-second attention span. Trends or nothing.", rot: 1.5, bg: "#e6dcc6" },
];

/** A pegboard of pinned viewer cards. Illustrative panel. */
export function Pegboard() {
  return (
    <div className="pegboard relative rounded-[28px] p-6 shadow-[0_40px_80px_-20px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.06)] sm:p-10">
      {[["14px", "14px"], ["14px", "calc(100% - 26px)"], ["calc(100% - 26px)", "14px"], ["calc(100% - 26px)", "calc(100% - 26px)"]].map(([x, y], i) => (
        <span key={i} className="absolute size-3 rounded-full bg-gradient-to-b from-[#6a6d6c] to-[#202322]" style={{ left: x, top: y }} />
      ))}
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 sm:gap-7">
        {PEOPLE.map((p, i) => (
          <Reveal key={p.name} delay={i * 0.07}>
            <figure className="relative rounded-sm bg-[#f6f2ea] p-2.5 pb-4 text-[#1a1a1a] shadow-[0_14px_24px_-8px_rgb(0_0_0/0.8)] transition duration-300 hover:-translate-y-1 hover:rotate-0" style={{ transform: `rotate(${p.rot}deg)` }}>
              <span className="absolute -top-2 left-1/2 size-3.5 -translate-x-1/2 rounded-full bg-gradient-to-b from-[#ff6b6b] to-[#b4261f] shadow-[0_2px_3px_rgb(0_0_0/0.5)]" />
              <div className="grid aspect-square place-items-center rounded-[2px]" style={{ background: `radial-gradient(circle at 50% 35%, ${p.bg}, #1a1a1a 120%)` }}>
                <span className="font-serif text-5xl text-black/75">{p.name[0]}</span>
              </div>
              <figcaption className="mt-2.5 px-0.5">
                <p className="font-serif text-xl leading-none">{p.name}, {p.age}</p>
                <p className="mt-1 font-mono text-[9px] uppercase tracking-wider text-black/50">{p.city} · {p.lang}</p>
                <p className="mt-2 text-[11px] leading-snug text-black/70">{p.note}</p>
              </figcaption>
            </figure>
          </Reveal>
        ))}
      </div>
      <p className="mt-6 text-right font-mono text-[10px] tracking-widest text-white/30">ILLUSTRATIVE PANEL · REAL PANELS ARE BUILT PER TEST</p>
    </div>
  );
}
