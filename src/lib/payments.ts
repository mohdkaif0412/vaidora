import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { adminClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/database.types";

const API = process.env.RAZORPAY_API_URL ?? "https://api.razorpay.com/v1";
const keys = () => ({ id: process.env.RAZORPAY_KEY_ID ?? "", secret: process.env.RAZORPAY_KEY_SECRET ?? "" });
export const paymentsEnabled = () => Boolean(keys().id && keys().secret && process.env.RAZORPAY_WEBHOOK_SECRET);

async function razorpay<T>(path: string, body: object, schema: z.ZodType<T>, idempotencyKey?: string): Promise<T> {
  const { id, secret } = keys();
  const res = await fetch(`${API}${path}`, {
    method: "POST", signal: AbortSignal.timeout(15_000), body: JSON.stringify(body),
    headers: {
      "Content-Type": "application/json", Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
      ...(idempotencyKey && { "X-Refund-Idempotency": idempotencyKey }),
    },
  });
  if (!res.ok) throw new Error(`Razorpay ${path} returned ${res.status}`);
  return schema.parse(await res.json());
}

function signatureMatches(payload: string, signature: string, secret: string) {
  const expected = createHmac("sha256", secret).update(payload).digest();
  const given = Buffer.from(signature, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function startPayment(orderId: string, userId: string) {
  if (!paymentsEnabled()) return { error: "UNKNOWN" };
  const db = adminClient();
  const { data: order } = await db.from("orders").select("id, order_no, total, status, payment_method, payment_status, rx_cleared_at")
    .eq("id", orderId).eq("user_id", userId).maybeSingle();
  const payable = order && order.payment_method === "razorpay" && ["pending", "failed"].includes(order.payment_status)
    && (order.status === "placed" || (order.status === "rx_review" && order.rx_cleared_at));
  if (!payable) return { error: "UNKNOWN" };

  // Razorpay lets one order be retried until it is paid, so reuse it instead of risking two payments.
  const { data: open } = await db.from("payments").select("provider_order_id").eq("order_id", order.id).in("status", ["created", "failed"])
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  let providerOrderId = open?.provider_order_id;
  if (!providerOrderId) {
    try {
      const created = await razorpay("/orders", { amount: order.total, currency: "INR", receipt: order.order_no, payment_capture: 1 }, z.object({ id: z.string() }));
      providerOrderId = created.id;
    } catch (e) {
      console.error("startPayment", e);
      return { error: "UNKNOWN" };
    }
    const { error } = await db.from("payments").insert({ order_id: order.id, provider_order_id: providerOrderId, amount: order.total });
    if (error) throw error;
  }
  return { checkout: { key: keys().id, orderId: providerOrderId, amount: order.total } };
}

/** The signature Razorpay gives the browser after payment. It speeds up confirmation; the webhook is the source of truth. */
export async function confirmFromBrowser(input: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) {
  if (!signatureMatches(`${input.razorpay_order_id}|${input.razorpay_payment_id}`, input.razorpay_signature, keys().secret)) return false;
  const db = adminClient();
  const { data: payment } = await db.from("payments").select("amount").eq("provider_order_id", input.razorpay_order_id).maybeSingle();
  if (!payment) return false;
  const { error } = await db.rpc("record_payment", {
    p_event_id: `browser:${input.razorpay_payment_id}`, p_type: "payment.captured", p_payload: {},
    p_provider_order_id: input.razorpay_order_id, p_provider_payment_id: input.razorpay_payment_id, p_amount: payment.amount,
  });
  if (error) throw error;
  return true;
}

const entity = <T extends z.ZodRawShape>(shape: T) => z.object({ entity: z.object(shape) });
const eventSchema = z.object({
  event: z.string(),
  payload: z.object({
    payment: entity({ id: z.string(), order_id: z.string().nullable(), amount: z.int() }).optional(),
    refund: entity({ id: z.string() }).optional(),
  }),
});

export async function handleWebhook(raw: string, signature: string | null, eventId: string | null) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature || !eventId || !signatureMatches(raw, signature, secret)) return { status: 401, result: "bad signature" };
  const parsed = eventSchema.safeParse(JSON.parse(raw));
  if (!parsed.success) return { status: 200, result: "ignored" };
  const { event, payload } = parsed.data;
  // Keep only what is needed: the full payload carries the customer's contact and card details.
  const kept: Json = { payment: payload.payment?.entity.id ?? null, refund: payload.refund?.entity.id ?? null, amount: payload.payment?.entity.amount ?? null };
  const db = adminClient();
  if ((event === "refund.processed" || event === "refund.failed") && payload.refund) {
    const { data, error } = await db.rpc("record_refund", { p_event_id: eventId, p_payload: kept, p_provider_refund_id: payload.refund.entity.id, p_status: event.slice(7) });
    if (error) throw error;
    return { status: 200, result: data };
  }
  const payment = payload.payment?.entity;
  if (!payment?.order_id) return { status: 200, result: "ignored" };
  const { data, error } = await db.rpc("record_payment", {
    p_event_id: eventId, p_type: event, p_payload: kept, p_provider_order_id: payment.order_id, p_provider_payment_id: payment.id, p_amount: payment.amount,
  });
  if (error) throw error;
  if (data === "amount_mismatch" || data === "paid_needs_attention") console.error("payment needs attention", eventId, data);
  return { status: 200, result: data };
}

/** Sends the whole captured amount back. The caller must already have checked that this is an owner. */
export async function refundOrder(orderId: string, reason: string, by: string) {
  const db = adminClient();
  const { data: payment } = await db.from("payments").select("id, provider_payment_id, amount, refunds(id, status)").eq("order_id", orderId).eq("status", "captured").maybeSingle();
  if (!payment?.provider_payment_id) return { error: "No captured payment was found for this order." };
  if (payment.refunds.some((r) => r.status !== "failed")) return { error: "A refund has already been started." };
  const refund = await razorpay(`/payments/${payment.provider_payment_id}/refund`, { amount: payment.amount, notes: { reason } }, z.object({ id: z.string(), status: z.string() }), `refund-${payment.id}-${payment.refunds.length}`);
  const { error } = await db.from("refunds").insert({ payment_id: payment.id, provider_refund_id: refund.id, amount: payment.amount, reason, created_by: by });
  if (error) throw error;
  if (refund.status === "processed") {
    await db.rpc("record_refund", { p_event_id: `api:${refund.id}`, p_payload: {}, p_provider_refund_id: refund.id, p_status: "processed" });
  }
  return {};
}
