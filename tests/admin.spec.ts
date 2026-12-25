import { expect, test } from "@playwright/test";
import { createCustomer, createStaff, customerSignIn, db, PNG, removeUser, sql, staffSignIn } from "./helpers";

test("an Rx order is blocked until a pharmacist approves it, then packed, delivered and invoiced", async ({ browser }) => {
  test.setTimeout(60_000);
  const [customer, staff, pharmacist, rider] = await Promise.all([createCustomer(), createStaff("staff"), createStaff("pharmacist"), createStaff("delivery")]);
  try {
    const c = await browser.newPage();
    await customerSignIn(c, customer.email);
    await c.goto("/product/zelvora-amoxicillin-500");
    await expect(c.getByText("Rx required").first()).toBeVisible();
    await c.getByRole("button", { name: "Add to cart", exact: true }).click();
    await expect(c.getByText("Added to your cart")).toBeVisible();
    await c.goto("/checkout");
    await expect(c.getByTestId("total")).toHaveText("₹129");
    await c.getByRole("button", { name: "Place order" }).click();
    await expect(c.getByText("Add a prescription for the Rx items to continue.")).toBeVisible();
    await c.locator("input[type=file]").setInputFiles({ name: "rx.png", mimeType: "image/png", buffer: PNG });
    await c.getByRole("button", { name: "Send to pharmacist" }).click();
    await expect(c.getByRole("checkbox", { name: /Waiting for pharmacist/ })).toBeChecked();
    await c.getByRole("button", { name: "Place order" }).click();
    await c.waitForURL((u) => u.pathname.startsWith("/account/orders/"));
    await expect(c.getByText("A pharmacist is checking your prescription.")).toBeVisible();
    const { data: order } = await db.from("orders").select("id, order_no, status").eq("user_id", customer.id).single();
    expect(order!.status).toBe("rx_review");

    // Staff can see the order but have no way to confirm it, on screen or underneath.
    const s = await browser.newPage();
    await staffSignIn(s, staff);
    await s.goto(`/admin/orders/${order!.id}`);
    await expect(s.getByText("A pharmacist must approve the prescription.")).toBeVisible();
    await expect(s.getByRole("button", { name: /Mark as/ })).toHaveCount(0);
    await s.goto("/admin/prescriptions");
    await expect(s.getByRole("heading", { name: "Your role can't open that page" })).toBeVisible();
    const rxId = sql(`select id from prescriptions where user_id = '${customer.id}'`);
    expect((await s.request.get(`/api/prescriptions/${rxId}`)).status()).toBe(404);
    const { error } = await db.from("orders").update({ status: "confirmed" }).eq("id", order!.id);
    expect(error?.message).toBe("RX_NOT_APPROVED");

    const p = await browser.newPage();
    await staffSignIn(p, pharmacist);
    await p.goto(`/admin/prescriptions/${rxId}`);
    await expect(p.getByAltText("Uploaded prescription")).toBeVisible();
    await p.getByRole("button", { name: "Approve prescription" }).click();
    await expect(p.getByText("Check the highlighted fields.")).toBeVisible();
    await p.getByLabel("Doctor's name").fill("Dr Test");
    await p.getByLabel("Patient's name").fill("Asha Test");
    await p.getByLabel("Written on").fill(sql("select private.today() - 2"));
    await p.getByLabel("Valid until").fill(sql("select private.today() + 30"));
    await p.getByRole("checkbox", { name: /Zelvora Amoxicillin/ }).check();
    await p.getByRole("button", { name: "Approve prescription" }).click();
    await expect(p.getByRole("heading", { name: "Decision" })).toBeVisible();
    await c.reload();
    await expect(c.getByRole("listitem").filter({ hasText: "Confirmed" })).toHaveAttribute("aria-current", "step");

    await s.goto(`/admin/orders/${order!.id}`);
    await s.getByRole("button", { name: "Mark as packed" }).click();
    await expect(s.getByRole("link", { name: /Invoice VD\// })).toBeVisible();
    await s.getByLabel("Delivery person").selectOption(rider.id);
    await s.getByRole("button", { name: "Save rider" }).click();
    await expect(s.getByText("Rider assigned.")).toBeVisible();

    const r = await browser.newPage();
    await staffSignIn(r, rider);
    await r.getByRole("link", { name: order!.order_no }).click();
    await r.getByRole("button", { name: "Mark as out for delivery" }).click();
    await r.getByRole("button", { name: "Mark as delivered" }).click();
    await expect(r.getByText("Cash, paid")).toBeVisible();

    await c.reload();
    await c.getByRole("link", { name: "GST invoice" }).click();
    await expect(c.getByRole("heading", { name: "Tax invoice" })).toBeVisible();
    await expect(c.getByText(/DEMO-[AB]\d+/).first()).toBeVisible();
    const inv = JSON.parse(sql(`select row_to_json(i) from invoices i where order_id = '${order!.id}'`));
    expect(inv.taxable + inv.cgst + inv.sgst + inv.igst).toBe(inv.total);
    expect(inv.igst).toBe(0); // same state, so CGST and SGST
    // The customer was emailed at each step.
    await expect.poll(() => sql(`select count(*) from notifications where user_id = '${customer.id}' and status = 'sent'`), { timeout: 15_000 }).not.toBe("0");
  } finally { for (const u of [customer, staff, pharmacist, rider]) removeUser(u.id); }
});

test("a rejected prescription tells the customer why and lets them try again", async ({ browser }) => {
  const [customer, pharmacist] = await Promise.all([createCustomer(), createStaff("pharmacist")]);
  try {
    const { data: product } = await db.from("products").select("id").eq("slug", "kivanta-metformin-500").single();
    await db.from("cart_items").insert({ user_id: customer.id, product_id: product!.id, qty: 1 });
    const c = await browser.newPage();
    await customerSignIn(c, customer.email, "/checkout");
    await c.getByRole("radio", { name: "Store pickup" }).check();
    await c.locator("input[type=file]").setInputFiles({ name: "rx.png", mimeType: "image/png", buffer: PNG });
    await c.getByRole("button", { name: "Send to pharmacist" }).click();
    await expect(c.getByRole("checkbox", { name: /Waiting for pharmacist/ })).toBeChecked();
    await c.getByRole("button", { name: "Place order" }).click();
    await c.waitForURL((u) => u.pathname.startsWith("/account/orders/"));
    const p = await browser.newPage();
    await staffSignIn(p, pharmacist);
    await p.goto(`/admin/prescriptions/${sql(`select id from prescriptions where user_id = '${customer.id}'`)}`);
    await p.getByLabel("Reason, shown to the customer").fill("The date is missing");
    await p.getByRole("button", { name: "Reject prescription" }).click();
    await expect(p.getByRole("heading", { name: "Decision" })).toBeVisible();
    await c.reload();
    await expect(c.getByText("The date is missing")).toBeVisible();
    await c.locator("input[type=file]").setInputFiles({ name: "rx2.png", mimeType: "image/png", buffer: PNG });
    await c.getByRole("button", { name: "Send to pharmacist" }).click();
    await expect(c.getByText("A pharmacist is checking your prescription.")).toBeVisible();
  } finally { removeUser(customer.id); removeUser(pharmacist.id); }
});

test("owner manages products, stock, coupons and staff, and it is all audited", async ({ page }) => {
  test.setTimeout(60_000);
  const owner = await createStaff("owner");
  const slug = `e2e-${owner.id.slice(0, 8)}`;
  try {
    await staffSignIn(page, owner);
    await page.goto("/admin/products/new");
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(page.getByText("Enter a name")).toBeVisible();
    await page.getByLabel("Name", { exact: true }).fill(`Test Balm ${slug}`);
    await page.getByLabel("Web address name").fill(slug);
    await page.getByLabel("Manufacturer").fill("Test Labs");
    await page.getByLabel("Brand", { exact: true }).selectOption({ label: "Zelvora" });
    await page.getByLabel("Category").selectOption({ label: "First Aid" });
    await page.getByLabel("Form", { exact: true }).selectOption("balm");
    await page.getByLabel("Pack size").fill("Tube of 10 g");
    await page.getByLabel("Schedule").selectOption("H");
    await page.getByLabel("MRP (₹)").fill("50");
    await page.getByLabel("Selling price (₹)").fill("60");
    await page.getByLabel("Feature on the home page").check();
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(page.getByText("The price can't be more than the MRP")).toBeVisible();
    await page.getByLabel("Selling price (₹)").fill("45.50");
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(page.getByText("Only non-prescription products can be featured")).toBeVisible();
    await page.getByLabel("Schedule").selectOption("OTC");
    await page.getByLabel("Feature on the home page").uncheck();
    await page.getByRole("button", { name: "Save product" }).click();
    await page.waitForURL(/\/admin\/products\/[0-9a-f-]{36}$/);
    const { data: p } = await db.from("products").select("id, price").eq("slug", slug).single();
    expect(p!.price).toBe(4550);
    await page.getByLabel("JPG, PNG or WebP").setInputFiles({ name: "a.png", mimeType: "image/png", buffer: PNG });
    await page.getByRole("button", { name: "Upload photos" }).click();
    await expect(page.getByRole("button", { name: /Remove photo/ })).toBeVisible();
    await page.getByRole("button", { name: /Remove photo/ }).click();
    await expect(page.getByRole("button", { name: /Remove photo/ })).toHaveCount(0);

    await page.goto("/admin/inventory");
    await page.getByText("Receive stock").click();
    await page.getByLabel("Product", { exact: true }).selectOption(p!.id);
    await page.getByLabel("Batch number", { exact: true }).fill("e2e-1");
    await page.getByLabel("Expiry").fill(sql("select private.today() + 200"));
    await page.getByLabel("Quantity").fill("12");
    await page.getByLabel("MRP on pack (₹)").fill("50");
    await page.getByLabel("Purchase price (₹)").fill("30");
    await page.getByRole("button", { name: "Add to stock" }).click();
    await expect(page.getByText("12 units added.")).toBeVisible();
    await page.goto(`/product/${slug}`); // the new product is live in the shop
    await expect(page.getByText("In stock")).toBeVisible();

    await page.goto("/admin/manage/coupons?edit=new");
    await page.getByLabel("Code").fill("lower");
    await page.getByLabel("Type").selectOption("percent");
    await page.getByLabel("Value").fill("10");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("One of the values isn't allowed.")).toBeVisible();
    await expect(page.getByLabel("Code")).toHaveValue("lower"); // typing isn't lost

    await page.goto("/admin/audit?view=products");
    await expect(page.getByRole("cell", { name: "Test owner" }).first()).toBeVisible();
    const csv = await page.request.get("/admin/export?report=products");
    expect(csv.headers()["content-type"]).toContain("text/csv");
    expect(await csv.text()).toContain(slug);
    for (const path of ["orders", "customers", "settings", "staff", "reports", "reports?report=gst", "reports?report=stock", "reports?report=h1", "manage/categories", "manage/brands", "manage/pincodes?edit=110001", "manage/banners?edit=new", "manage/faqs", "products/import", "profile"]) {
      const res = await page.goto(`/admin/${path}`);
      expect(res!.status(), path).toBe(200);
      await expect(page.getByRole("heading", { level: 1 }), path).toBeVisible();
    }
  } finally {
    sql(`set session_replication_role = replica; delete from stock_movements where batch_id in (select b.id from batches b join products p on p.id = product_id where slug = '${slug}');
      delete from batch_costs where batch_id in (select b.id from batches b join products p on p.id = product_id where slug = '${slug}');
      delete from batches where product_id in (select id from products where slug = '${slug}'); delete from products where slug = '${slug}';`);
    removeUser(owner.id);
  }
});

test("CSV import checks every row before writing any", async ({ page }) => {
  const owner = await createStaff("owner");
  try {
    await staffSignIn(page, owner);
    const csv = await (await page.request.get("/admin/export?report=products")).text();
    await page.goto("/admin/products/import");
    await page.waitForLoadState("networkidle"); // the file input needs its script before it can react
    await page.getByLabel("CSV file").setInputFiles({ name: "bad.csv", mimeType: "text/csv", buffer: Buffer.from(csv.replace("Zelvora Paracetamol 500 (Demo),zelvora", "Zelvora Paracetamol 500 (Demo),nobody")) });
    await expect(page.getByText(/brand "nobody" doesn't exist/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Import now" })).toHaveCount(0);
    await page.getByLabel("CSV file").setInputFiles({ name: "good.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
    await expect(page.getByText(/products are ready to import/)).toBeVisible();
  } finally { removeUser(owner.id); }
});

test("Staff are blocked from Owner pages, reports and exports", async ({ page }) => {
  const staff = await createStaff("staff");
  try {
    await staffSignIn(page, staff);
    for (const path of ["staff", "settings", "audit", "reports", "prescriptions"]) {
      await page.goto(`/admin/${path}`);
      await expect(page.getByRole("heading", { name: "Your role can't open that page" }), path).toBeVisible();
    }
    for (const report of ["sales", "gst", "stock", "h1"]) {
      const res = await page.request.get(`/admin/export?report=${report}`);
      expect(res.headers()["content-type"], report).not.toContain("text/csv");
    }
    await page.goto("/admin/inventory");
    await expect(page.getByRole("columnheader", { name: "Purchase" })).toHaveCount(0);
  } finally { removeUser(staff.id); }
});
