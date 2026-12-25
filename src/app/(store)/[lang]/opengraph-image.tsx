import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Velmeda medical store: a green medicine cabinet with amber bottles";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const cabinet = await readFile(join(process.cwd(), "public/stills/og-cabinet.png"), "base64");
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#FFD449", color: "#0A2A1F" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", paddingLeft: 80, width: 600 }}>
        <svg width="96" height="96" viewBox="0 0 64 64"><rect width="64" height="64" rx="18" fill="#00824E" /><path d="M49 13 34.5 48" stroke="#FFB61E" strokeWidth="9" strokeLinecap="round" /><path d="M15 17 29.5 48h5" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>
        <div style={{ fontSize: 92, marginTop: 36, letterSpacing: -3 }}>Velmeda</div>
        <div style={{ fontSize: 34, marginTop: 12, color: "#0A2A1F" }}>Medical store. Prescriptions checked by a pharmacist.</div>
      </div>
      {/* eslint-disable-next-line jsx-a11y/alt-text */}
      <img src={`data:image/png;base64,${cabinet}`} width={600} height={630} style={{ objectFit: "contain" }} />
    </div>, size);
}
