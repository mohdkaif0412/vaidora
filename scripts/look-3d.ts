/** Looks at the live 3D pages on a real GPU. Run: npx tsx --env-file=.env.local scripts/look-3d.ts <folder> */
import { chromium, devices } from "@playwright/test";
import { createCustomer, db, readCode, removeUser } from "../tests/helpers";

const dir = process.argv[2], base = process.env.NEXT_PUBLIC_SITE_URL!;
async function main() {
  const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
  const user = await createCustomer();
  let cookies: Awaited<ReturnType<import("@playwright/test").BrowserContext["cookies"]>> = [];
  try {
    for (const [name, options] of [["d", { viewport: { width: 1440, height: 900 } }], ["m", { ...devices["Pixel 7"], viewport: { width: 375, height: 760 }, deviceScaleFactor: 1 }]] as const) {
      const ctx = await browser.newContext(options);
      const page = await ctx.newPage();
      page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && console.log(name, page.url(), m.text().slice(0, 300)));
      page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
      const ready = () => page.waitForFunction(() => document.documentElement.dataset["3d"] === "on", null, { timeout: 15_000 });
      await page.goto(`${base}/?force3d`);
      await ready();
      for (const i of [0, 1, 3, 8, 9, 10]) {
        await page.evaluate((n) => { const r = document.querySelectorAll("[data-scene]")[n].getBoundingClientRect(); window.scrollTo({ top: n ? r.top + scrollY + r.height / 2 - innerHeight / 2 : 0, behavior: "instant" }); }, i);
        await page.waitForTimeout(1300);
        await page.screenshot({ path: `${dir}/3d-${name}-home${i}.png` });
      }
      for (const [n, p] of [["product", "/product/kivanta-vitamin-c-500"], ["strip", "/product/zelvora-paracetamol-500"], ["category", "/category/skin-care"]]) {
        await page.goto(`${base}${p}?force3d`); await ready(); await page.waitForTimeout(1200);
        await page.screenshot({ path: `${dir}/3d-${name}-${n}.png` });
        if (n === "product") {
          await page.getByRole("button", { name: "Add to cart", exact: true }).click();
          await page.waitForTimeout(720);
          await page.screenshot({ path: `${dir}/3d-${name}-drop.png` });
        }
      }
      if (cookies.length) await ctx.addCookies(cookies);
      else {
      await page.goto(`${base}/login?next=/account`);
      await page.getByLabel("Email address").fill(user.email); await page.getByRole("button", { name: "Send code" }).click();
      await page.getByLabel("6-digit code").fill(await readCode(user.email)); await page.getByRole("button", { name: "Sign in", exact: true }).click();
      await page.waitForURL((u) => u.pathname === "/account");
      cookies = await ctx.cookies();
      }
      const { data: item } = await db.from("products").select("id").eq("slug", "tulwick-aloe-gel").single();
      await db.from("cart_items").upsert({ user_id: user.id, product_id: item!.id, qty: 1 });
      const { data: o } = await db.rpc("place_order", { p_user: user.id, p_fulfilment: "pickup", p_payment_method: "cod", p_idempotency_key: crypto.randomUUID() });
      if (o) { await db.from("orders").update({ status: "confirmed" }).eq("id", o[0].order_id); await page.goto(`${base}/account/orders/${o[0].order_no}?force3d`); await ready(); await page.waitForTimeout(2600); await page.screenshot({ path: `${dir}/3d-${name}-track.png` }); }
      await ctx.close();
    }
  } finally { removeUser(user.id); await browser.close(); }
}
main().catch((e) => { console.error(e); process.exit(1); });
