/**
 * Photographs each blank pack shape from the 3D models, plus a mask of its printed area. PackArt tints the mask
 * with a product's label colour, so any product gets a realistic picture. Run with the site up: npm run packs
 */
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:3100";
const SHAPES = [["bottle", "bottle", "tablet"], ["bottle-white", "bottle", "lotion"], ["box", "box", ""], ["tube", "tube", ""], ["strip", "strip", ""], ["device", "device", ""]];
type Hook = { claim: (s: object) => void; wake: () => void; turn: number; tilt: number; scene3d: { traverse: (f: (o: never) => void) => void } };

async function main() {
  const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
  const page = await browser.newPage({ viewport: { width: 560, height: 560 }, deviceScaleFactor: 1 });
  await page.goto(`${base}/product/zelvora-paracetamol-500?force3d`);
  await page.waitForFunction(() => document.documentElement.dataset["3d"] === "on", null, { timeout: 20_000 });
  await page.addStyleTag({ content: "html,body,body *{background:transparent!important} body *{visibility:hidden!important} .stage-host,.stage-host *{visibility:visible!important} .stage-host{position:fixed!important;inset:0!important;width:560px;height:560px;z-index:99} body *{transform:none!important;overflow:visible!important}" });
  for (const [name, kind, form] of SHAPES) {
    const shoot = async () => { await page.waitForTimeout(1100); return page.screenshot({ omitBackground: true }); };
    await page.evaluate(([k, f]) => {
      const v = (window as unknown as { vaidora: Hook }).vaidora, el = document.querySelector(".stage-host")!.parentElement!;
      v.claim({ el, data: { scene: "product", pack: { kind: k, form: f, name: "", composition: null, pack: "", colour: "#ffffff" } } });
      v.turn = k === "box" ? -0.42 : k === "bottle" ? 0 : -0.16; v.tilt = 0.06; v.wake();
    }, [kind, form]);
    const photo = await shoot();
    await sharp(photo).webp({ quality: 84 }).toFile(`public/packs/${name}.webp`);
    // Everything printed glows white, everything else goes black, and brightness becomes the mask.
    await page.evaluate((white) => {
      const v = (window as unknown as { vaidora: Hook }).vaidora;
      type M = { isMesh?: boolean; name: string; parent: M | null; material: Record<string, unknown> & { color?: { set: (c: string) => void }; emissive?: { set: (c: string) => void } }; geometry: { type: string } };
      v.scene3d.traverse((o: never) => {
        const m = o as M;
        if (!m.isMesh || !m.material?.color) return;
        const print = m.name === "label" || (white && m.geometry.type === "LatheGeometry" && !!m.parent && (m as unknown as { position: { y: number } }).position.y === 0 && m.material.roughness === 0.35);
        if (!m.material.emissive) { (m as unknown as { visible: boolean }).visible = false; return; }
        m.material.map = null; m.material.color.set("#000"); m.material.emissive.set(print ? "#fff" : m.name === "pill" ? "#aaa" : "#000"); m.material.emissiveIntensity = 1;
        m.material.envMapIntensity = 0; m.material.clearcoat = 0; m.material.metalness = 0; m.material.roughness = 1; m.material.needsUpdate = true;
      });
      v.wake();
    }, name === "bottle-white");
    const mask = await shoot();
    const { data, info } = await sharp(mask).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let i = 0; i < data.length; i += 4) { const a = Math.round((data[i] * data[i + 3]) / 255); data[i] = data[i + 1] = data[i + 2] = 255; data[i + 3] = Math.min(255, Math.max(0, (a - 25) * 1.25)); }
    await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).webp({ quality: 60, alphaQuality: 90 }).toFile(`public/packs/${name}-mask.webp`);
    // A fresh pack next time: these materials have been painted over.
    await page.evaluate(() => { const v = (window as unknown as { vaidora: Hook }).vaidora, el = document.querySelector(".stage-host")!.parentElement!; v.claim({ el, data: { scene: "track", step: 0, total: 2 } }); v.wake(); });
    await page.waitForTimeout(300);
    console.log(name);
  }
  await browser.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
