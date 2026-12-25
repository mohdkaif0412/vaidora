import { expect, test } from "@playwright/test";
import { createCustomer, customerSignIn, db, PNG, removeUser, sql } from "./helpers";

test("buying an OTC item: typo search, guest cart, sign in, coupon, cash on delivery", async ({ page }) => {
  const user = await createCustomer(false);
  try {
    await page.goto("/");
    const box = page.getByRole("combobox", { name: "Search medicines and products" }).last();
    await box.fill("vitamn c");
    await expect(page.getByRole("option", { name: /Kivanta Vitamin C 500/ }).last()).toBeVisible();
    await box.press("ArrowDown");
    await box.press("Enter");
    await page.waitForURL("**/product/**vitamin-c-500");
    await page.goto("/product/kivanta-vitamin-c-500");
    await page.getByRole("button", { name: "Increase quantity" }).click();
    await page.getByRole("button", { name: "Add to cart", exact: true }).click();
    await expect(page.getByText("Added to your cart")).toBeVisible();
    await page.goto("/cart");
    await expect(page.getByText("₹418").first()).toBeVisible();
    await page.getByRole("link", { name: "Go to checkout" }).click();
    await page.waitForURL("**/login?next=/checkout");
    await customerSignIn(page, user.email, "/checkout"); // the guest cart comes along

    await page.getByRole("button", { name: "Save address" }).click();
    await expect(page.getByText("Enter a 6-digit pincode.")).toBeVisible();
    await page.getByLabel("Full name").fill("Asha Test");
    await page.getByLabel("Mobile number").fill("98765 43210");
    await page.getByLabel("House and street").fill("12 Test Lane");
    await page.getByLabel("Pincode").fill("110001");
    await page.getByLabel("City").fill("New Delhi");
    await page.getByLabel("State").selectOption("Delhi");
    await page.getByRole("button", { name: "Save address" }).click();
    await expect(page.getByTestId("total")).toHaveText("₹448"); // 418 + 30 delivery
    await page.getByLabel("Coupon code").fill("nope");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText("That coupon isn't valid.")).toBeVisible();
    await page.getByLabel("Coupon code").fill("demo10");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByTestId("total")).toHaveText("₹406.20");
    await page.getByRole("button", { name: "Place order" }).click();
    await page.waitForURL("**/account/orders/VD*");
    await expect(page.getByText("Thank you. Your order is in.")).toBeVisible();
    const { data } = await db.from("orders").select("status, total, discount, payment_method, order_items(qty)").eq("user_id", user.id).single();
    expect(data).toEqual({ status: "placed", total: 40620, discount: 4180, payment_method: "cod", order_items: [{ qty: 2 }] });
    await page.getByRole("button", { name: "Cancel order" }).click();
    await page.getByRole("group", { name: "Cancel this order?" }).getByRole("button", { name: "Cancel order" }).click();
    await expect(page.getByText("This order was cancelled.")).toBeVisible();
  } finally { removeUser(user.id); }
});

test("a Schedule X item cannot be ordered", async ({ page }) => {
  await page.goto("/product/praxeta-methylphenidate-10");
  await expect(page.getByText("It is never sold online.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Add to cart" })).toHaveCount(0);
  // Going around the page doesn't help: the database refuses the cart row and the order line.
  const user = await createCustomer();
  try {
    const { data: x } = await db.from("products").select("id").eq("slug", "praxeta-methylphenidate-10").single();
    const { error } = await db.from("cart_items").insert({ user_id: user.id, product_id: x!.id, qty: 1 });
    expect(error?.message).toBe("SCHEDULE_X");
  } finally { removeUser(user.id); }
});

test("expired stock cannot be sold", async ({ page }) => {
  await page.goto("/product/marunex-zinc-50"); // its only batch has expired
  await expect(page.getByText("Out of stock")).toBeVisible();
  await expect(page.getByRole("button", { name: "Add to cart", exact: true })).toHaveCount(0);
  const user = await createCustomer();
  try {
    const { data: p } = await db.from("products").select("id").eq("slug", "marunex-zinc-50").single();
    await db.from("cart_items").insert({ user_id: user.id, product_id: p!.id, qty: 1 });
    const { error } = await db.rpc("place_order", { p_user: user.id, p_fulfilment: "pickup", p_payment_method: "cod", p_idempotency_key: crypto.randomUUID() });
    expect(error?.message).toBe("OUT_OF_STOCK");
    await customerSignIn(page, user.email, "/cart");
    await expect(page.getByText("Not enough stock.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Go to checkout" })).toHaveCount(0);
  } finally { removeUser(user.id); }
});

test("prescription uploads: fakes are refused, real files are private", async ({ page, browser }) => {
  const user = await createCustomer();
  const other = await createCustomer();
  try {
    await customerSignIn(page, user.email, "/upload-prescription");
    const input = page.locator("input[type=file]");
    await input.setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hi") });
    await expect(page.getByText("Use a JPG, PNG or PDF file.")).toBeVisible();
    await input.setInputFiles({ name: "fake.png", mimeType: "image/png", buffer: Buffer.from("<script>alert(1)</script>") });
    await page.getByRole("button", { name: "Send to pharmacist" }).click();
    await expect(page.getByText("That file isn't a real JPG, PNG or PDF.")).toBeVisible();
    await input.setInputFiles({ name: "rx.png", mimeType: "image/png", buffer: PNG });
    await expect(page.getByAltText("Preview of your prescription")).toBeVisible();
    await page.getByRole("button", { name: "Send to pharmacist" }).click();
    await expect(page.getByRole("heading", { name: "Prescription received" })).toBeVisible();
    const id = sql(`select id from prescriptions where user_id = '${user.id}'`);
    expect((await page.request.get(`/api/prescriptions/${id}`)).status()).toBe(200);
    const stranger = await browser.newPage();
    expect((await stranger.request.get(`/api/prescriptions/${id}`)).status()).toBe(404);
    await customerSignIn(stranger, other.email);
    expect((await stranger.request.get(`/api/prescriptions/${id}`)).status()).toBe(404);
  } finally { removeUser(user.id); removeUser(other.id); }
});
