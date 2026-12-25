import { expect, test } from "@playwright/test";

test("search engines get metadata, language links and structured data", async ({ page, request }) => {
  const types = async () => (await page.locator('script[type="application/ld+json"]').allTextContents()).map((x) => JSON.parse(x)["@type"]);
  await page.goto("/");
  expect(await types()).toContain("Pharmacy");
  await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
  expect((await request.get(new URL((await page.locator('meta[property="og:image"]').getAttribute("content"))!).pathname)).headers()["content-type"]).toBe("image/png");
  await page.goto("/product/zelvora-paracetamol-500");
  await expect.poll(types).toEqual(expect.arrayContaining(["Product", "BreadcrumbList"]));
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/product\/zelvora-paracetamol-500$/);
  await expect(page.locator('link[hreflang="hi-IN"]')).toHaveAttribute("href", /\/hi\/product\//);
  const map = await (await request.get("/sitemap.xml")).text();
  expect(map).toContain("/hi/category/vitamins");
  expect(map).not.toContain("/admin");
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /admin");
  for (const path of ["/cart", "/login", "/admin/login", "/product/not-real"]) { await page.goto(path); await expect(page.locator('meta[name="robots"]').first(), path).toHaveAttribute("content", /noindex/); }
});
