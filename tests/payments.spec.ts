import { createHmac, randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createCustomer, createStaff, customerSignIn, db, removeUser, sql, staffSignIn } from "./helpers";

const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
test.skip(!secret, "RAZORPAY_WEBHOOK_SECRET is not set");

async function pendingOrder(userId: string, slug: string) {
  const { data: p } = await db.from("products").select("id").eq("slug", slug).single();
  await db.from("cart_items").insert({ user_id: userId, product_id: p!.id, qty: 1 });
  const { data, error } = await db.rpc("place_order", { p_user: userId, p_fulfilment: "pickup", p_payment_method: "razorpay", p_idempotency_key: randomUUID() });
  if (error) throw error;
  const order = data[0], rzp = `order_${randomUUID().slice(0, 12)}`;
  await db.from("payments").insert({ order_id: order.order_id, provider_order_id: rzp, amount: order.total });
  return { id: order.order_id, total: order.total, rzp };
}
const event = (rzp: string, amount: number, name = "payment.captured") => JSON.stringify({ event: name, payload: { payment: { entity: { id: `pay_${rzp.slice(6)}`, order_id: rzp, amount, contact: "+919999999999" } } } });
const state = (id: string) => sql(`select status || '/' || payment_status from orders where id = '${id}'`);

test("webhooks: forged and altered ones are refused, repeats do nothing, late money is flagged", async ({ request }) => {
  const user = await createCustomer();
  const send = (body: string, id: string, sign = createHmac("sha256", secret!).update(body).digest("hex")) => request.post("/api/razorpay/webhook", { data: Buffer.from(body), headers: { "content-type": "application/json", "x-razorpay-signature": sign, "x-razorpay-event-id": id } });
  try {
    const a = await pendingOrder(user.id, "tulwick-adhesive-bandages");
    const body = event(a.rzp, a.total), id = `evt_${randomUUID()}`;
    expect((await send(body, id, "00".repeat(32))).status()).toBe(401);
    expect((await send(body.replace(String(a.total), "1"), id, createHmac("sha256", secret!).update(body).digest("hex"))).status()).toBe(401);
    expect(state(a.id)).toBe("placed/pending");
    expect((await (await send(event(a.rzp, 1), `evt_${randomUUID()}`)).json()).result).toBe("amount_mismatch");
    expect((await (await send(body, id)).json()).result).toBe("paid");
    expect(state(a.id)).toBe("confirmed/paid");
    expect((await (await send(body, id)).json()).result).toBe("duplicate");
    expect((await (await send(body, `evt_${randomUUID()}`)).json()).result).toBe("already_paid");
    expect(sql(`select count(*) from payment_events where provider_event_id = '${id}' and payload::text like '%contact%'`)).toBe("0"); // no personal details kept

    const b = await pendingOrder(user.id, "tulwick-crepe-bandage");
    await send(event(b.rzp, b.total, "payment.failed"), `evt_${randomUUID()}`);
    expect(state(b.id)).toBe("placed/failed"); // can still be retried
    await db.from("orders").update({ status: "cancelled" }).eq("id", b.id);
    expect((await (await send(event(b.rzp, b.total), `evt_${randomUUID()}`)).json()).result).toBe("refund_due");

    const rx = await pendingOrder(user.id, "zelvora-amlodipine-5");
    await send(event(rx.rzp, rx.total), `evt_${randomUUID()}`);
    expect(state(rx.id)).toBe("rx_review/paid"); // paying never skips the pharmacist
  } finally { removeUser(user.id); }
});

test("the cron route needs its secret", async ({ request }) => {
  expect((await request.get("/api/cron")).status()).toBe(401);
  expect((await request.get("/api/cron", { headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } })).status()).toBe(200);
});

test("paying online confirms the order, and an owner can refund it", async ({ page, browser }) => {
  test.skip(process.env.RAZORPAY_STAND_IN !== "1", "needs the stand-in: see README");
  const user = await createCustomer(), owner = await createStaff("owner");
  try {
    // Plays the part of Razorpay's popup: pays, then signs the result as Razorpay would.
    await page.exposeFunction("signFor", (o: string, p: string) => createHmac("sha256", "standin_secret").update(`${o}|${p}`).digest("hex"));
    await page.route("https://checkout.razorpay.com/**", (r) => r.fulfill({ contentType: "text/javascript", body: `window.Razorpay = class { constructor(o) { this.o = o; } on() {} async open() { const p = "pay_" + this.o.order_id.slice(6); this.o.handler({ razorpay_order_id: this.o.order_id, razorpay_payment_id: p, razorpay_signature: await signFor(this.o.order_id, p) }); } };` }));
    const { data: p } = await db.from("products").select("id").eq("slug", "tulwick-sterile-gauze").single();
    await db.from("cart_items").insert({ user_id: user.id, product_id: p!.id, qty: 1 });
    await customerSignIn(page, user.email, "/checkout");
    await page.getByRole("radio", { name: /Pay online/ }).check();
    await expect(page.getByTestId("total")).toHaveText("₹165");
    await page.getByRole("button", { name: "Place order" }).click();
    await page.waitForURL((u) => u.pathname.startsWith("/account/orders/"));
    await expect(page.getByRole("listitem").filter({ hasText: "Confirmed" })).toHaveAttribute("aria-current", "step");
    const id = sql(`select id from orders where user_id = '${user.id}'`);
    expect(state(id)).toBe("confirmed/paid");

    await page.getByRole("button", { name: "Cancel order" }).isHidden(); // confirmed orders are cancelled by the store
    await db.from("orders").update({ status: "cancelled" }).eq("id", id);
    expect(state(id)).toBe("cancelled/refund_due");
    const admin = await browser.newPage();
    admin.on("dialog", (d) => d.accept());
    await staffSignIn(admin, owner);
    await admin.goto(`/admin/orders/${id}`);
    await admin.getByLabel("Reason for refund").fill("Customer asked");
    await admin.getByRole("button", { name: /^Refund/ }).click();
    await expect(admin.getByText("Online, refunded")).toBeVisible();
    expect(state(id)).toBe("refunded/refunded");
  } finally { removeUser(user.id); removeUser(owner.id); }
});
