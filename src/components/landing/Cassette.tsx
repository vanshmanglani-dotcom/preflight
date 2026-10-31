/** A "creative tape": the ad file as a physical object, reels turning. */
export function Cassette({ label = "AD_01 · FINAL_v3", sub = "0:15 · 9:16", className = "" }: { label?: string; sub?: string; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <div className="relative aspect-[1.6] rounded-[8%/13%] bg-gradient-to-b from-[#d7d9d6]/90 to-[#9ea3a0]/90 p-[5%] shadow-[0_24px_40px_-12px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.6)]">
        <div className="relative h-[58%] rounded-[6%/12%] bg-[#f4efe2] p-[5%] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]">
          <p className="font-serif text-[clamp(9px,1.05vw,15px)] italic leading-none text-[#1d1d1d]">{label}</p>
          <p className="mt-[3%] font-mono text-[clamp(5px,0.55vw,8px)] tracking-widest text-[#ff5a1f]">{sub}</p>
          <div className="absolute inset-x-[18%] bottom-[10%] flex h-[38%] items-center justify-between rounded-full bg-[#2a1d14] px-[4%]">
            {[0, 1].map((i) => (
              <span key={i} className="reel grid aspect-square h-[78%] place-items-center rounded-full bg-[#e8e1d1]">
                <span className="block size-[46%] rounded-full border-[3px] border-dashed border-[#2a1d14]" />
              </span>
            ))}
          </div>
        </div>
        <div className="mx-auto mt-[5%] h-[18%] w-[62%] rounded-t-[30%] bg-black/25" />
      </div>
      <style>{`.reel > span { animation: spin 3.2s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
