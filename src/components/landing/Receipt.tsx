/** Thermal-paper style printout of a reality check. Sample data, labelled as such. */
export function Receipt() {
  const rows = [
    { ad: "AD_01 price-first", pred: 1, real: 1 },
    { ad: "AD_02 ugc-unbox", pred: 2, real: 3 },
    { ad: "AD_03 founder", pred: 3, real: 2 },
    { ad: "AD_04 studio-shot", pred: 4, real: 4 },
  ];
  return (
    <div className="relative mx-auto w-full max-w-sm rotate-[1.5deg] transition duration-500 hover:rotate-0">
      <div className="receipt bg-[#f3f0e8] px-7 pt-8 pb-12 font-mono text-[12px] leading-relaxed text-[#262626] shadow-[0_40px_60px_-20px_rgb(0_0_0/0.9)]">
        <p className="text-center text-[11px] tracking-[0.35em]">PREFLIGHT</p>
        <p className="text-center text-[10px] text-black/50">REALITY CHECK · SAMPLE</p>
        <p className="my-3 border-t border-dashed border-black/30" />
        <p>TEST ......... DIWALI HOOKS</p>
        <p>GOAL ......... STOP THE SCROLL</p>
        <p>METRIC ....... HOOK RATE</p>
        <p className="my-3 border-t border-dashed border-black/30" />
        <div className="grid grid-cols-[1fr_auto_auto] gap-x-4">
          <span className="text-black/50">CREATIVE</span><span className="text-black/50">PRED</span><span className="text-black/50">REAL</span>
          {rows.map((r) => (
            <span key={r.ad} className="contents"><span>{r.ad}</span><span className="text-center">#{r.pred}</span><span className="text-center">#{r.real}</span></span>
          ))}
        </div>
        <p className="my-3 border-t border-dashed border-black/30" />
        <p>WINNER IN TOP 3 ........... YES</p>
        <p>RANK AGREEMENT ............ 0.80</p>
        <p className="mt-5 text-center font-serif text-3xl tracking-normal italic">Called it.</p>
        <p className="mt-1 text-center text-[10px] text-black/45">THANK YOU FOR NOT GUESSING</p>
      </div>
      <style>{`.receipt { -webkit-mask: conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 16px 100%; mask: conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 16px 100%; }`}</style>
    </div>
  );
}
