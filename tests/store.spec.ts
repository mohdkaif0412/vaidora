import { expect, test } from "@playwright/test";

test("English and Hindi pages set their language and link to each other", async ({ page }) => {
  await page.goto("/login");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByRole("link", { name: "हिन्दी" }).click();
  await expect(page).toHaveURL(/\/hi\/login$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/:\d+\/login$/);
});

test("prescription medicines are not promoted on the home page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Everyday Care" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Prescription Medicines" })).toHaveCount(0);
});

test("licence details are marked as samples", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("[DRUG LICENCE NO.]")).toBeVisible();
  await expect(page.getByText("Sample details.")).toBeVisible();
});

test("keyboard users can skip to the content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
});

test("unknown pages return 404", async ({ page }) => {
  expect((await page.goto("/no/such/page"))?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "We couldn't find that page" })).toBeVisible();
});

test("no page scrolls sideways and the console is clean", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(e.message));
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/", "/hi", "/shop", "/hi/shop", "/product/zelvora-paracetamol-500", "/category/vitamins", "/cart", "/upload-prescription", "/contact", "/faq", "/login", "/admin/login"]) {
      await page.goto(path);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(extra, `${path} at ${width}px`).toBeLessThanOrEqual(0);
    }
  }
  expect(problems).toEqual([]);
});

test("header fits on one line on small phones in both languages", async ({ page }) => {
  for (const width of [360, 375]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/", "/hi"]) {
      await page.goto(path);
      const header = await page.getByRole("banner").boundingBox();
      expect(header!.height, `${path} at ${width}px`).toBeLessThan(140);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(extra, `${path} at ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});
