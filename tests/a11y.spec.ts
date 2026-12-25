import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { createCustomer, createStaff, customerSignIn, db, removeUser, staffSignIn } from "./helpers";

test.use({ reducedMotion: "reduce" });
async function check(page: Page, paths: string[]) {
  for (const path of paths) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map((v) => `${path}: ${v.id} ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  }
}
test("public pages meet WCAG AA", async ({ page }) => { await check(page, ["/", "/hi", "/shop", "/product/zelvora-paracetamol-500", "/product/praxeta-methylphenidate-10", "/category/vitamins", "/cart", "/contact", "/faq", "/policies/privacy", "/login", "/admin/login"]); });
test("checkout and account meet WCAG AA", async ({ page }) => {
  const user = await createCustomer();
  try {
    const { data } = await db.from("products").select("id").eq("slug", "zelvora-amoxicillin-500").single();
    await db.from("cart_items").insert({ user_id: user.id, product_id: data!.id, qty: 1 });
    await customerSignIn(page, user.email);
    await check(page, ["/cart", "/checkout", "/upload-prescription", "/account", "/account/addresses"]);
  } finally { removeUser(user.id); }
});
test("admin meets WCAG AA", async ({ page }) => {
  const owner = await createStaff("owner");
  try { await staffSignIn(page, owner); await check(page, ["/admin", "/admin/orders", "/admin/products", "/admin/products/new", "/admin/inventory", "/admin/settings", "/admin/staff", "/admin/audit", "/admin/manage/coupons?edit=new"]); } finally { removeUser(owner.id); }
});
test("with reduced motion the home page shows still pictures and never starts 3D", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.locator('img.still-only[src*="hero"]')).toBeVisible();
});
