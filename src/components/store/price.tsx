import { money } from "@/lib/format";

export function Price({ price, mrp, mrpLabel, off, large = false }: { price: number; mrp: number; mrpLabel: string; off: string; large?: boolean }) {
  const saved = Math.floor(((mrp - price) / mrp) * 100);
  return (
    <p className="price flex flex-wrap items-baseline gap-x-2">
      <span className={`font-semibold ${large ? "text-3xl" : "text-lg"}`}>{money(price)}</span>
      {price < mrp && (<>
        <span className="text-sm text-ink-soft">{mrpLabel} <s>{money(mrp)}</s></span>
        {large && saved > 0 && <span className="rounded-full bg-coral-ink px-2.5 py-0.5 text-sm font-bold text-white">{saved}% {off}</span>}
      </>)}
    </p>
  );
}
