"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getUser } from "@/lib/auth";
import { readGuestCart, writeGuestCart } from "@/lib/cart";
import { errorCode } from "@/lib/errors";
import { isLocale, localePath } from "@/lib/i18n/config";
import { confirmFromBrowser, paymentsEnabled, startPayment } from "@/lib/payments";
import { clientIp, withinLimit } from "@/lib/rate-limit";
import { addressSchema, checkoutSchema, pincodeSchema, placeSchema, type AddressInput } from "@/lib/schemas";
import { adminClient, publicClient, userClient } from "@/lib/supabase/server";
import { storeDate } from "@/lib/dates";
import { deliverSoon } from "@/lib/notify";

export type Result<T = object> = ({ error?: undefined } & T) | { error: string };

export async function setQuantity(productId: string, qty: number, mode: "set" | "add" = "set"): Promise<Result> {
  const input = z.object({ productId: z.uuid(), qty: z.int().min(0).max(50) }).safeParse({ productId, qty });
  if (!input.success) return { error: "UNKNOWN" };
  const user = await getUser();
  const db = await userClient();
  const { data: product } = await db.from("products").select("schedule, max_per_order").eq("id", productId).is("archived_at", null).maybeSingle();
  if (qty > 0) {
    if (!product) return { error: "PRODUCT_UNAVAILABLE" };
    if (product.schedule === "X") return { error: "SCHEDULE_X" };
  }
  if (user) {
    if (qty === 0) {
      const { error } = await db.from("cart_items").delete().eq("user_id", user.id).eq("product_id", productId);
      if (error) return { error: errorCode(error)! };
    } else {
      let next = qty;
      if (mode === "add") {
        const { data } = await db.from("cart_items").select("qty").eq("user_id", user.id).eq("product_id", productId).maybeSingle();
        next += data?.qty ?? 0;
      }
      const { error } = await db.from("cart_items").upsert({ user_id: user.id, product_id: productId, qty: next }, { onConflict: "user_id,product_id" });
      if (error) return { error: errorCode(error)! };
    }
  } else {
    const cart = await readGuestCart();
    if (qty === 0) delete cart[productId];
    else {
      const next = mode === "add" ? (cart[productId] ?? 0) + qty : qty;
      if (next > product!.max_per_order || Object.keys(cart).length >= 40) return { error: "MAX_PER_ORDER" };
      cart[productId] = next;
    }
    await writeGuestCart(cart);
  }
  refresh();
  return {};
}

export async function checkPincode(pincode: string): Promise<Result<{ served: boolean; fee?: number; days?: number }>> {
  const input = pincodeSchema.safeParse(pincode);
  if (!input.success) return { error: "BAD_PINCODE" };
  const { data, error } = await publicClient().from("delivery_pincodes").select("fee, eta_days").eq("pincode", input.data).eq("active", true).maybeSingle();
  if (error) return { error: errorCode(error)! };
  return data ? { served: true, fee: data.fee, days: data.eta_days } : { served: false };
}

export async function saveAddress(input: AddressInput): Promise<Result<{ id: string }>> {
  const user = await getUser();
  if (!user) return { error: "SIGN_IN" };
  const parsed = addressSchema.safeParse(input);
  if (!parsed.success) return { error: "UNKNOWN" };
  const { phone, line2, ...rest } = parsed.data;
  const db = await userClient();
  const { count } = await db.from("addresses").select("id", { count: "exact", head: true });
  if ((count ?? 0) >= 20) return { error: "LIMIT" };
  const { data, error } = await db.from("addresses")
    .insert({ ...rest, line2: line2 || null, phone: `+91${phone}`, user_id: user.id, is_default: !count }).select("id").single();
  if (error) return { error: errorCode(error)! };
  refresh();
  return { id: data.id };
}

export async function removeAddress(form: FormData) {
  const id = z.uuid().parse(form.get("id"));
  await (await userClient()).from("addresses").delete().eq("id", id);
  refresh();
}
export async function makeDefaultAddress(form: FormData) {
  const id = z.uuid().parse(form.get("id"));
  const db = await userClient();
  const user = await getUser();
  if (!user) return;
  await db.from("addresses").update({ is_default: false }).eq("user_id", user.id).eq("is_default", true);
  await db.from("addresses").update({ is_default: true }).eq("id", id);
  refresh();
}

const quoteSchema = z.object({ subtotal: z.number(), discount: z.number(), delivery_fee: z.number(), tax: z.number(), total: z.number(), needs_rx: z.boolean() });
export type Quote = z.infer<typeof quoteSchema>;

export async function getQuote(raw: unknown): Promise<Result<{ quote: Quote }>> {
  const user = await getUser();
  if (!user) return { error: "SIGN_IN" };
  const input = checkoutSchema.safeParse(raw);
  if (!input.success) return { error: "UNKNOWN" };
  const { data, error } = await adminClient().rpc("quote_order", {
    p_user: user.id, p_fulfilment: input.data.fulfilment, p_payment_method: input.data.payment,
    p_address_id: input.data.addressId ?? undefined, p_coupon: input.data.coupon ?? undefined,
  });
  if (error) return { error: errorCode(error)! };
  return { quote: quoteSchema.parse(data) };
}

export async function placeOrder(raw: unknown): Promise<Result<{ orderNo: string }>> {
  const user = await getUser();
  if (!user) return { error: "SIGN_IN" };
  const input = placeSchema.safeParse(raw);
  if (!input.success) return { error: "UNKNOWN" };
  const v = input.data;
  if (v.payment === "razorpay" && !paymentsEnabled()) return { error: "UNKNOWN" };
  if (!(await withinLimit("checkout", user.id, await clientIp()))) return { error: "LIMIT" };
  const { data, error } = await adminClient().rpc("checkout", {
    p_user: user.id, p_fulfilment: v.fulfilment, p_payment_method: v.payment, p_idempotency_key: v.key,
    p_expected_total: v.expectedTotal, p_address_id: v.addressId ?? undefined, p_coupon: v.coupon ?? undefined, p_prescription_ids: v.prescriptionIds,
  });
  if (error) return { error: errorCode(error)! };
  deliverSoon();
  refresh();
  return { orderNo: data[0].order_no };
}

export async function beginPayment(orderId: string): Promise<Result<{ checkout: { key: string; orderId: string; amount: number } }>> {
  const user = await getUser();
  const id = z.uuid().safeParse(orderId);
  if (!user || !id.success) return { error: "SIGN_IN" };
  if (!(await withinLimit("checkout", `pay:${user.id}`))) return { error: "LIMIT" };
  return startPayment(id.data, user.id);
}

export async function confirmPayment(raw: unknown): Promise<Result> {
  const text = z.string().max(200);
  const input = z.object({ razorpay_order_id: text, razorpay_payment_id: text, razorpay_signature: text }).safeParse(raw);
  if (!input.success || !(await confirmFromBrowser(input.data))) return { error: "UNKNOWN" };
  deliverSoon();
  refresh();
  return {};
}

export async function cancelOrder(orderId: string): Promise<Result> {
  const { error } = await (await userClient()).rpc("cancel_my_order", { p_order_id: z.uuid().parse(orderId) });
  if (error) return { error: errorCode(error)! };
  deliverSoon();
  refresh();
  return {};
}

export async function reorder(form: FormData) {
  const lang = String(form.get("lang"));
  const { error } = await (await userClient()).rpc("reorder", { p_order_id: z.uuid().parse(form.get("id")) });
  if (error) throw new Error(errorCode(error)!);
  redirect(localePath(isLocale(lang) ? lang : "en", "/cart"));
}

export async function saveReminder(productId: string, days: number): Promise<Result> {
  const user = await getUser();
  if (!user) return { error: "SIGN_IN" };
  const input = z.object({ productId: z.uuid(), days: z.int().min(7).max(180) }).safeParse({ productId, days });
  if (!input.success) return { error: "UNKNOWN" };
  const { error } = await (await userClient()).from("refill_reminders").upsert(
    { user_id: user.id, product_id: productId, interval_days: days, next_due: storeDate(days), active: true }, { onConflict: "user_id,product_id" });
  return error ? { error: errorCode(error)! } : {};
}
export async function removeReminder(form: FormData) {
  await (await userClient()).from("refill_reminders").delete().eq("id", z.uuid().parse(form.get("id")));
  refresh();
}
