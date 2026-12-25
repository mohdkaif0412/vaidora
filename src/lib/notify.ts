import "server-only";
import { after } from "next/server";
import { env } from "@/lib/env";
import { money } from "@/lib/format";
import { adminClient } from "@/lib/supabase/server";

type Payload = { order_no?: string; total?: number; pickup?: boolean; reason?: string | null; name?: string; slug?: string };
type Copy = [subject: string, body: string];

function compose(template: string, p: Payload, hi: boolean): Copy | null {
  const no = p.order_no ?? "";
  const pick = (en: Copy, hindi: Copy) => (hi ? hindi : en);
  switch (template) {
    case "order_placed": return pick([`Order ${no} received`, `We've received your order for ${money(p.total ?? 0)}.`], [`ऑर्डर ${no} मिल गया`, `आपका ${money(p.total ?? 0)} का ऑर्डर मिल गया है।`]);
    case "order_rx_review": return pick([`Order ${no}: prescription check`, "A pharmacist is checking your prescription. We'll write as soon as it's done."], [`ऑर्डर ${no}: प्रिस्क्रिप्शन जाँच`, "फ़ार्मासिस्ट आपका प्रिस्क्रिप्शन जाँच रहे हैं। पूरा होते ही बताएँगे।"]);
    case "rx_cleared": return pick([`Order ${no}: approved, please pay`, `Your prescription is approved. Pay ${money(p.total ?? 0)} within 48 hours to confirm your order.`], [`ऑर्डर ${no}: मंज़ूर, भुगतान करें`, `प्रिस्क्रिप्शन मंज़ूर है। ऑर्डर पक्का करने के लिए 48 घंटे में ${money(p.total ?? 0)} का भुगतान करें।`]);
    case "order_confirmed": return pick([`Order ${no} confirmed`, "Your order is confirmed and will be packed soon."], [`ऑर्डर ${no} पक्का`, "आपका ऑर्डर पक्का है और जल्द पैक होगा।"]);
    case "order_packed": return p.pickup
      ? pick([`Order ${no} is packed`, "Your order is packed. We'll tell you when you can collect it."], [`ऑर्डर ${no} पैक हो गया`, "आपका ऑर्डर पैक हो गया है। लेने का समय हम बताएँगे।"])
      : pick([`Order ${no} is packed`, "Your order is packed and waiting for a rider."], [`ऑर्डर ${no} पैक हो गया`, "आपका ऑर्डर पैक हो गया है।"]);
    case "order_out_for_delivery": return p.pickup
      ? pick([`Order ${no} is ready for pickup`, "You can collect your order from the store during opening hours."], [`ऑर्डर ${no} स्टोर पर तैयार`, "दुकान के समय में आकर अपना ऑर्डर ले सकते हैं।"])
      : pick([`Order ${no} is on its way`, "Your order is out for delivery."], [`ऑर्डर ${no} निकल चुका है`, "आपका ऑर्डर डिलीवरी के लिए निकल चुका है।"]);
    case "order_delivered": return pick([`Order ${no} complete`, "Your order is complete. The GST invoice is in your account."], [`ऑर्डर ${no} पूरा`, "आपका ऑर्डर पूरा हो गया। GST बिल आपके खाते में है।"]);
    case "order_cancelled": return pick([`Order ${no} cancelled`, "Your order was cancelled. If you paid online, we'll refund you."], [`ऑर्डर ${no} रद्द`, "आपका ऑर्डर रद्द हो गया। ऑनलाइन भुगतान किया था तो पैसे वापस मिलेंगे।"]);
    case "order_refunded": return pick([`Order ${no} refunded`, "Your refund has been processed."], [`ऑर्डर ${no}: पैसे वापस`, "आपके पैसे वापस कर दिए गए हैं।"]);
    case "rx_approved": return pick(["Prescription approved", "A pharmacist approved your prescription."], ["प्रिस्क्रिप्शन मंज़ूर", "फ़ार्मासिस्ट ने आपका प्रिस्क्रिप्शन मंज़ूर कर दिया है।"]);
    case "rx_rejected": return pick(["We couldn't approve your prescription", `Reason: ${p.reason ?? ""}. You can upload another from your account.`], ["प्रिस्क्रिप्शन मंज़ूर नहीं हुआ", `कारण: ${p.reason ?? ""}। खाते से दूसरा अपलोड कर सकते हैं।`]);
    case "refill": return pick(["Time to refill?", `You asked us to remind you about ${p.name}.`], ["दोबारा लेने का समय?", `आपने ${p.name} की याद दिलाने को कहा था।`]);
    default: return null;
  }
}

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

async function send(to: string, subject: string, text: string, link: string, hi: boolean) {
  const from = process.env.EMAIL_FROM ?? "Velmeda <orders@example.com>";
  const html = `<div style="font-family:Arial,sans-serif;color:#0A2A1F;max-width:480px;margin:0 auto;padding:32px 24px"><p style="font-size:22px;font-weight:700;color:#00824E">Velmeda</p><p style="font-size:16px;line-height:1.6">${escape(text)}</p><p><a href="${escape(link)}" style="display:inline-block;background:#00824E;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none">${hi ? "Velmeda पर देखें" : "Open Velmeda"}</a></p></div>`;
  const plain = `${text}\n\n${link}`;
  const provider = process.env.EMAIL_PROVIDER;
  const address = /^(.*)<(.+)>$/.exec(from);
  const res = provider === "resend"
    ? await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to, subject, html, text: plain }), signal: AbortSignal.timeout(10_000) })
    : await fetch("http://127.0.0.1:54324/api/v1/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ From: { Email: address?.[2] ?? from, Name: address?.[1].trim() ?? "" }, To: [{ Email: to }], Subject: subject, HTML: html, Text: plain }), signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`email provider returned ${res.status}`);
}

export async function deliverQueue() {
  if (!["resend", "mailpit"].includes(process.env.EMAIL_PROVIDER ?? "")) return 0; // messages wait in the queue
  const db = adminClient();
  const { data, error } = await db.rpc("claim_notifications", { p_limit: 20 });
  if (error) throw error;
  let sent = 0;
  for (const n of data) {
    const p = n.payload as Payload;
    const hi = n.locale === "hi";
    const copy = compose(n.template, p, hi);
    const path = p.order_no ? `/account/orders/${p.order_no}` : p.slug ? `/product/${p.slug}` : "/account/prescriptions";
    try {
      if (copy) await send(n.email, copy[0], copy[1], `${env.NEXT_PUBLIC_SITE_URL}${hi ? "/hi" : ""}${path}`, hi);
      await db.from("notifications").update({ status: "sent", sent_at: new Date().toISOString() }).eq("id", n.id);
      sent++;
    } catch (e) {
      await db.from("notifications").update({ last_error: String(e).slice(0, 300) }).eq("id", n.id);
    }
  }
  return sent;
}

/** Sends after the response, so email never slows down or breaks an order. The cron job picks up anything missed. */
export const deliverSoon = () => after(() => deliverQueue().catch((e) => console.error("deliverQueue", e)));
