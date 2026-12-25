/** The mark is a V built from a mortar wall and a leaning marigold pestle. */
export function Mark({ className = "size-9", invert = false }: { className?: string; invert?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="18" fill={invert ? "#ffffff" : "#00824e"} />
      <g strokeWidth="10" strokeLinecap="round" fill="none">
        <path d="M49 14 34.5 47" stroke="#ffb61e" />
        <path d="M15 17 29.5 47h5" stroke={invert ? "#00824e" : "#ffffff"} strokeLinejoin="round" />
      </g>
    </svg>
  );
}
export function Wordmark({ invert = false }: { invert?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5" role="img" aria-label="Vaidora">
      <Mark invert={invert} />
      {/* The dot of the i is a marigold capsule, drawn over a dotless ı. */}
      <span aria-hidden="true" className={`font-display text-[1.7rem] leading-none font-bold tracking-[-0.04em] ${invert ? "text-white" : ""}`}>
        Va<span className="relative">ı<span className="absolute top-[0.11em] left-1/2 h-[0.17em] w-[0.31em] -translate-x-1/2 -rotate-[24deg] rounded-full bg-amber" /></span>dora
      </span>
    </span>
  );
}
