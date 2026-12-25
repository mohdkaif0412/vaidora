/**
 * Renders the fallback pictures from the live 3D scenes. Run after changing a model:
 *   npm run build && npm run start   (another terminal)   npm run stills
 */
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:3100";
const NAMES = ["hero", "open", "everyday-care", "vitamins", "baby-care", "skin-care", "devices", "first-aid", "prescription", "parcel", "visit"];

async function main() {
  const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
  const page = await browser.newPage({ viewport: { width: 900, height: 720 }, deviceScaleFactor: 1 });
  page.on("console", (m) => m.type() === "error" && console.error(m.text()));
  await page.goto(`${base}/?force3d`);
  await page.waitForFunction(() => document.documentElement.dataset["3d"] === "on", null, { timeout: 20_000 });
  await page.evaluate(() => { (window as unknown as { vaidora: { centred: boolean } }).vaidora.centred = true; (window as unknown as { vaidora: { wake: () => void } }).vaidora.wake(); });
  await page.addStyleTag({ content: "html,body{background:transparent!important} body *{visibility:hidden!important} .stage-host,.stage-host *{visibility:visible!important}" });
  for (const [i, name] of NAMES.entries()) {
    // The parcel is caught just before its lid closes, so its contents show.
    await page.evaluate(([n, nudge]) => { const r = document.querySelectorAll("[data-scene]")[n].getBoundingClientRect(); window.scrollTo({ top: r.top + scrollY + r.height / 2 - innerHeight / 2 - nudge, behavior: "instant" }); }, [i, name === "parcel" ? 250 : 0]);
    await page.waitForTimeout(1600);
    const png = await page.screenshot({ omitBackground: true });
    const { size } = await sharp(png).webp({ quality: 80, alphaQuality: 85 }).toFile(`public/stills/${name}.webp`);
    if (name === "hero") await sharp(png).trim().resize({ height: 580 }).png({ palette: true }).toFile("public/stills/og-cabinet.png");
    console.log(name, `${Math.round(size / 1024)} KB`);
  }
  await browser.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
