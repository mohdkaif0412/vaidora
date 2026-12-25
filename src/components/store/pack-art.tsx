import { readableOn } from "@/lib/themes";

type Kind = "bottle" | "box" | "tube" | "strip" | "device";
const PLASTIC = new Set(["lotion", "wash", "cleanser", "gel", "drops"]);
/** Where the print goes on each photo, in its own 560 x 560 space. */
const PRINT: Record<Kind, { x: number; y: number; w: number; size: number; turn?: string }> = {
  bottle: { x: 280, y: 338, w: 172, size: 42 }, box: { x: 262, y: 268, w: 172, size: 42, turn: "skewY(4.5)" }, tube: { x: 280, y: 190, w: 152, size: 38 },
  strip: { x: 284, y: 329, w: 300, size: 36, turn: "rotate(1.6 284 329)" }, device: { x: 276, y: 398, w: 132, size: 30, turn: "rotate(0.8 276 398)" },
};

/** A photo of the 3D pack, tinted and printed from product data. Works for any product, with no image to upload. */
export function PackArt({ kind, colour, name, form, className = "", eager = false }: { kind: Kind; colour: string; name: string; form?: string; className?: string; eager?: boolean }) {
  const shot = kind === "bottle" && PLASTIC.has(form ?? "") ? "bottle-white" : kind;
  const [brand, ...rest] = name.replace(/\s*\(Demo\)$/, "").split(" ");
  const line = rest.join(" ");
  const p = PRINT[kind];
  const fit = (text: string, size: number) => Math.min(size, (p.w / Math.max(text.length, 1)) * 1.78);
  const mask = `url(/packs/${shot}-mask.webp) center / contain no-repeat`;
  return (
    <span aria-hidden="true" className={`relative block aspect-square ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- 15 KB, already sized, shared by every product of this shape */}
      <img src={`/packs/${shot}.webp`} alt="" width={560} height={560} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" className="absolute inset-0 size-full object-contain" />
      <span className="absolute inset-0 mix-blend-multiply" style={{ background: colour, mask, WebkitMask: mask }} />
      <svg viewBox="0 0 560 560" className="absolute inset-0 size-full" fill={readableOn(colour)} fontFamily="var(--font-display)" textAnchor="middle">
        <g transform={p.turn}>
          <text x={p.x} y={p.y - (line ? 4 : -10)} fontWeight="700" fontSize={fit(brand, p.size)}>{brand}</text>
          <text x={p.x} y={p.y + 24} fontWeight="500" fontSize={fit(line.slice(0, 22), p.size * 0.52)}>{line.length > 22 ? `${line.slice(0, 21)}…` : line}</text>
        </g>
      </svg>
    </span>
  );
}
