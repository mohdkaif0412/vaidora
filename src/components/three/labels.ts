import { CanvasTexture, SRGBColorSpace } from "three";
import { readableOn } from "@/lib/themes";
import type { PackData } from "./store";

const FONT = () => getComputedStyle(document.documentElement).getPropertyValue("--font-bricolage") || "sans-serif";
type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;

export function paint(w: number, h: number, draw: Draw) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!, w, h);
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export function fitText(c: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, size: number, weight = 600) {
  let s = size;
  do { c.font = `${weight} ${s}px ${FONT()}`; s -= 2; } while (c.measureText(text).width > max && s > 10);
  c.fillText(text, x, y);
}
function wrap(c: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (c.measureText(next).width > max && line) { lines.push(line); line = word; } else line = next;
  }
  return [...lines, line].slice(0, 3);
}
/** Prints a pack label from product data. `span` is the share of the width that faces the front. */
export const packLabel = (p: PackData, w: number, h: number, span = 1) => paint(w, h, (c) => {
  c.fillStyle = p.colour;
  c.fillRect(0, 0, w, h);
  if (!p.name) return; // blank stock for scripts/render-packs.ts
  c.fillStyle = "rgba(255,255,255,.94)";
  c.fillRect(0, h * 0.78, w, h * 0.22);
  c.fillStyle = "rgba(255,255,255,.35)";
  c.fillRect(0, h * 0.755, w, h * 0.008);
  const [brand, ...rest] = p.name.replace(/\s*\(Demo\)$/, "").split(" ");
  const left = w / 2 - (w * span) / 2 + w * span * 0.09, max = w * span * 0.82;
  c.fillStyle = readableOn(p.colour);
  c.textBaseline = "alphabetic";
  fitText(c, brand, left, h * 0.26, max, h * 0.17);
  c.font = `500 ${h * 0.085}px ${FONT()}`;
  wrap(c, rest.join(" "), max).forEach((l, i) => c.fillText(l, left, h * 0.4 + i * h * 0.1));
  c.fillStyle = "#0a2a1f";
  fitText(c, p.composition ?? p.pack, left, h * 0.87, max, h * 0.058, 500);
  fitText(c, p.composition ? `${p.pack}   DEMO` : "DEMO", left, h * 0.95, max, h * 0.05, 400);
});
