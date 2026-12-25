import { test, type Page } from "@playwright/test";
import { createCustomer, createStaff, customerSignIn, db, removeUser, staffSignIn } from "./helpers";

// For visual review, not assertions. Run: SHOTS=folder npx playwright test screenshots
const dir = process.env.SHOTS;
test.skip(!dir, "set SHOTS to a folder");
test.setTimeout(90_000);

const visit = async (page: Page, width: number, list: string[][]) => {
  for (const [name, path] of list) {
    await page.goto(path);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${dir}/${name}-${width}.png`, fullPage: true });
  }
};
for (const width of [375, 768, 1440]) {
  test(`public ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await visit(page, width, [["home", "/"], ["home-hi", "/hi"], ["shop", "/shop"], ["search", "/search?q=paracetmol"], ["product", "/product/zelvora-paracetamol-500"], ["product-rx", "/product/zelvora-amoxicillin-500"], ["product-x", "/product/praxeta-methylphenidate-10"], ["category", "/category/vitamins"], ["about", "/about"], ["contact", "/contact"], ["faq", "/faq"], ["policy", "/policies/privacy"], ["login", "/login"]]);
  });
  test(`customer ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const user = await createCustomer();
    try {
      const { data } = await db.from("products").select("id").in("slug", ["zelvora-amoxicillin-500", "ombrixa-baby-lotion"]);
      await customerSignIn(page, user.email);
      await db.from("cart_items").insert(data!.map((p) => ({ user_id: user.id, product_id: p.id, qty: 2 })));
      await visit(page, width, [["cart", "/cart"], ["checkout", "/checkout"], ["upload", "/upload-prescription"], ["addresses", "/account/addresses"]]);
      const { data: order } = await db.rpc("place_order", { p_user: user.id, p_fulfilment: "delivery", p_payment_method: "cod", p_idempotency_key: crypto.randomUUID(), p_address_id: (await db.from("addresses").select("id").eq("user_id", user.id).single()).data!.id });
      await visit(page, width, [["order", `/account/orders/${order![0].order_no}`], ["orders", "/account"], ["checkout-hi-empty", "/hi/cart"]]);
    } finally { removeUser(user.id); }
  });
  test(`admin ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const owner = await createStaff("owner");
    try {
      await staffSignIn(page, owner);
      await visit(page, width, (process.env.ADMIN_PAGES ?? "admin").split(",").map((p) => [`admin-${p.replaceAll("/", "-")}`, p === "admin" ? "/admin" : `/admin/${p}`]));
    } finally { removeUser(owner.id); }
  });
}
