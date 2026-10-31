/** A phone scrolling a Reels-style feed, with a viewer HUD showing who swiped when. Sample content. */
const ADS = [
  { bg: "from-[#ff8a4c] via-[#ff5f6d] to-[#7a1f5c]", line: "50% OFF ends tonight", who: "Ananya, 27 · Pune", verdict: "watched 9.2s" },
  { bg: "from-[#3b5bff] via-[#6b4dff] to-[#1a1240]", line: "We tried it for 30 days", who: "Rohit, 22 · Lucknow", verdict: "swiped at 1.4s" },
  { bg: "from-[#5cff9d] via-[#1d8a52] to-[#06281a]", line: "Made in Jaipur, by hand", who: "Meera, 34 · Bengaluru", verdict: "watched 6.0s" },
  { bg: "from-[#f2a6d8] via-[#c25ea8] to-[#3d0f33]", line: "Your skin, but better", who: "Kabir, 29 · Delhi", verdict: "swiped at 0.8s" },
];

export function Phone({ className = "" }: { className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <div className="rounded-[22%/11%] bg-gradient-to-b from-[#2b2d2c] to-[#0e0f0f] p-[5%] shadow-[0_30px_60px_-15px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.12)]">
        <div className="relative aspect-[9/19] overflow-hidden rounded-[18%/8.5%] bg-black">
          <div className="phone-feed absolute inset-x-0 top-0">
            {[...ADS, ADS[0]].map((a, i) => (
              <div key={i} className={`relative flex aspect-[9/19] flex-col justify-end bg-gradient-to-br ${a.bg} p-[9%]`}>
                <div className="absolute top-[5%] left-[9%] text-[clamp(6px,0.7vw,9px)] font-semibold text-white/80">Reels</div>
                <p className="font-serif text-[clamp(11px,1.35vw,18px)] leading-tight text-white">{a.line}</p>
                <p className="mt-1 text-[clamp(5px,0.6vw,8px)] text-white/70">Sponsored</p>
                <div className="mt-[8%] rounded-md bg-black/55 px-[6%] py-[4%] font-mono text-[clamp(5px,0.62vw,8px)] text-phosphor backdrop-blur">
                  {a.who}<br /><span className="text-white/80">→ {a.verdict}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="absolute top-[1.8%] left-1/2 h-[2.6%] w-[30%] -translate-x-1/2 rounded-full bg-black" />
        </div>
      </div>
      <style>{`
        .phone-feed { animation: feed 12s cubic-bezier(.7,0,.2,1) infinite; }
        @keyframes feed {
          0%, 20% { transform: translateY(0); }
          25%, 45% { transform: translateY(-20%); }
          50%, 70% { transform: translateY(-40%); }
          75%, 95% { transform: translateY(-60%); }
          100% { transform: translateY(-80%); }
        }
      `}</style>
    </div>
  );
}
