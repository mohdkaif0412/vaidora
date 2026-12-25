import { BadgeCheck, Ban, Banknote, Check, ClipboardCheck, CreditCard, House, MapPin, MessageCircle, Package, ReceiptText, RotateCcw, Store, Truck, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { CancelOrder } from "@/components/store/cancel-order";
import { OrderRxUpload } from "@/components/store/order-rx-upload";
import { PackArt } from "@/components/store/pack-art";
import { PayButton } from "@/components/store/pay-button";
import { TrackStage } from "@/components/three/stage-slots";
import { buttonClass } from "@/components/ui/button";
import { accountPage } from "@/lib/account";
import { env } from "@/lib/env";
import { formatDate, money } from "@/lib/format";
import { localePath } from "@/lib/i18n/config";
import { stepsFor } from "@/lib/order-status";
import { pageLocale } from "@/lib/page";
import { paymentsEnabled } from "@/lib/payments";
import { reorder } from "@/lib/shop-actions";
import { getSettings } from "@/lib/store-data";
import { softTint } from "@/lib/themes";

const addressShape = z.object({ recipient: z.string(), phone: z.string(), line1: z.string(), line2: z.string().nullable(), city: z.string(), state: z.string(), pincode: z.string() });

export async function generateMetadata({ params }: PageProps<"/[lang]/account/orders/[no]">): Promise<Metadata> {
  return { title: (await pageLocale(params)).t.order.title, robots: { index: false } };
}
export default async function OrderPage({ params, searchParams }: PageProps<"/[lang]/account/orders/[no]">) {
  const { lang, t, user, db } = await accountPage(params);
  const { no } = await params;
  const query = await searchParams;
  const { data: o, error } = await db.from("orders")
    .select("*, order_items(id, name, pack_size, qty, mrp, unit_price, discount, line_total, schedule, products(slug, form, pack_type_3d, label_colour)), order_events(status, created_at), prescriptions(id, status, reject_reason), invoices(invoice_no)")
    .eq("order_no", no).eq("user_id", user.id).maybeSingle();
  if (error) throw error;
  if (!o) notFound();
  const w = t.order;
  const settings = await getSettings();
  const needsRx = o.order_items.some((i) => i.schedule !== "OTC");
  const over = o.status === "cancelled" || o.status === "refunded";
  const steps = stepsFor(o.fulfilment, needsRx);
  const at = steps.findIndex((s) => s.status === o.status);
  const when = new Map(o.order_events.map((e) => [e.status, e.created_at]));
  const address = o.address ? addressShape.parse(o.address) : null;
  const awaitingRx = o.status === "rx_review" && !o.rx_cleared_at;
  const rejected = awaitingRx && !o.prescriptions.some((p) => p.status !== "rejected");
  const reason = o.prescriptions.findLast((p) => p.status === "rejected")?.reject_reason;
  const canPay = paymentsEnabled() && o.payment_method === "razorpay" && ["pending", "failed"].includes(o.payment_status) && (o.status === "placed" || (o.status === "rx_review" && Boolean(o.rx_cleared_at)));
  const message = over ? (o.payment_status === "refund_due" ? w.refundDue : w.cancelled) : rejected ? (o.prescriptions.length ? w.rxRejected : t.checkout.rxMissing) : awaitingRx ? w.rxWaiting : canPay ? (needsRx ? w.rxCleared : w.payPending) : query.new ? w.thanks : null;
  const shown = over ? steps.filter((s) => when.has(s.status)).concat({ status: o.status, shown: o.status }) : steps;
  const headline = over ? w.status[o.status] : w.status[steps[Math.max(at, 0)].shown];
  const saved = o.order_items.reduce((n, i) => n + (i.mrp - i.unit_price) * i.qty, 0) + o.discount;
  const pickup = o.fulfilment === "pickup";
  const card = "rounded-lg bg-white p-5 shadow-card sm:p-7";
  return (
    <>
      {message && (
        <div className={`mb-5 flex items-start gap-4 rounded-lg p-5 sm:items-center sm:p-6 ${rejected ? "bg-coral-tint" : over ? "bg-white shadow-card" : canPay || awaitingRx ? "bg-amber-tint" : "bg-green-tint"}`}>
          <span aria-hidden="true" className={`grid size-12 shrink-0 place-items-center rounded-full ${rejected ? "bg-coral-ink text-white" : over ? "bg-porcelain" : canPay || awaitingRx ? "bg-amber" : "bg-green text-white"}`}>{over ? <Ban className="size-6" /> : awaitingRx ? <ClipboardCheck className="size-6" /> : canPay ? <CreditCard className="size-6" /> : <Check className="size-6" strokeWidth={3} />}</span>
          <p role="status" className="text-lg font-semibold">{message}{rejected && reason && <span className="block text-base font-normal">{t.account.reason}: {reason}</span>}</p>
        </div>
      )}
      {canPay && <div className="mb-5"><PayButton orderId={o.id} email={user.email} autoStart={query.pay === "1"} t={{ payNow: w.payNow, paying: w.paying, payDone: w.payDone, payFailed: w.payFailed }} total={money(o.total)} /></div>}
      {rejected && <div className={`mb-5 ${card}`}><OrderRxUpload t={t.upload} orderId={o.id} url={env.NEXT_PUBLIC_SUPABASE_URL} anonKey={env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY} /></div>}

      <section aria-labelledby="status" className="overflow-hidden rounded-lg bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 p-5 sm:p-7">
          <div>
            <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-base font-semibold tracking-normal text-ink-soft"><span>{w.title} <span className="price text-ink">{o.order_no}</span></span><span className="font-normal">{formatDate(o.created_at, lang, true)}</span></h1>
            <p id="status" className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">{headline}</p>
          </div>
          <p className="price leading-tight sm:text-right"><span className="text-sm text-ink-soft">{t.checkout.total}</span><br /><span className="text-2xl font-bold">{money(o.total)}</span></p>
        </div>
        {!over && <TrackStage step={Math.max(at, 0)} total={steps.length} pickup={pickup} />}
        <ol aria-label={w.progress} className="grid p-5 sm:p-7 md:auto-cols-fr md:grid-flow-col">
          {shown.map((s, i, all) => {
            const done = over || i <= at, current = over ? i === all.length - 1 : i === at, last = i === all.length - 1;
            const Icon = s.status === "cancelled" ? Ban : s.status === "refunded" ? RotateCcw : pickup && s.status === "out_for_delivery" ? Store : ICONS[s.status] ?? Check;
            return (
              <li key={s.shown} aria-current={current ? "step" : undefined} className="relative flex gap-4 pb-6 last:pb-0 md:flex-col md:items-center md:gap-3 md:pb-0 md:text-center">
                {!last && <span aria-hidden="true" className={`absolute top-12 bottom-0 left-[22px] w-1 rounded-full md:top-[22px] md:bottom-auto md:left-[calc(50%+30px)] md:h-1 md:w-[calc(100%-60px)] ${over || i < at ? "bg-green" : "bg-mist"}`} />}
                <span aria-hidden="true" className={`grid size-12 shrink-0 place-items-center rounded-full ${current ? (s.status === "cancelled" ? "bg-coral-ink text-white" : s.status === "delivered" ? "bg-green text-white ring-4 ring-green-tint" : "bg-amber text-ink ring-4 ring-amber/30") : done ? "bg-green text-white" : "bg-porcelain text-line-strong ring-2 ring-mist ring-inset"}`}>{done && !current ? <Check className="size-6" strokeWidth={3} /> : <Icon className="size-6" />}</span>
                <div className="self-center"><p className={`leading-snug ${current ? "font-bold" : done ? "font-semibold" : "text-ink-soft"}`}>{w.status[s.shown]}{current && <span className="sr-only"> ({w.current})</span>}</p>{when.has(s.status) && <p className="mt-0.5 text-sm text-ink-soft">{formatDate(when.get(s.status)!, lang, true)}</p>}</div>
              </li>
            );
          })}
        </ol>
      </section>

      <div data-checkout className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <section aria-labelledby="items" className={card}>
          <h2 id="items" className="text-2xl">{w.items}</h2>
          <ul className="mt-5 grid gap-4">
            {o.order_items.map((i) => {
              // A product archived since the order was placed is no longer readable, so fall back to a plain box.
              const p = i.products as typeof i.products | null, colour = p?.label_colour ?? "#5b7486", name = i.name.replace(/\s*\(Demo\)$/, "");
              return (
                <li key={i.id} className="grid grid-cols-[80px_minmax(0,1fr)_auto] items-center gap-4 sm:grid-cols-[96px_minmax(0,1fr)_auto] sm:gap-5">
                  <span className="relative aspect-square overflow-hidden rounded-md" style={{ background: `radial-gradient(circle at 50% 45%, ${softTint(colour, 10)} 0 34%, ${softTint(colour, 28)} 100%)` }}><PackArt eager kind={p?.pack_type_3d ?? "box"} colour={colour} name={i.name} form={p?.form} className="absolute! inset-[-10%]" /></span>
                  <div className="min-w-0">
                    <p className="leading-snug font-semibold sm:text-lg">{p ? <Link className="underline-offset-4 hover:underline" href={localePath(lang, `/product/${p.slug}`)}>{name}</Link> : name}</p>
                    <p className="text-sm text-ink-soft">{i.pack_size}</p><p className="price mt-1 text-sm">{t.product.qty}: <strong>{i.qty}</strong></p>
                  </div>
                  <p className="price text-lg font-bold">{money(i.unit_price * i.qty)}</p>
                </li>
              );
            })}
          </ul>
          <dl className="price mt-6 grid gap-2 border-t-2 border-dashed border-mist pt-5">
            <Row k={t.checkout.subtotal} v={money(o.subtotal)} />
            {o.discount > 0 && <Row k={t.checkout.discount} v={`−${money(o.discount)}`} good />}
            {!pickup && <Row k={t.checkout.fee} v={o.delivery_fee ? money(o.delivery_fee) : t.checkout.free} good={!o.delivery_fee} />}
            <div className="mt-1 flex items-baseline justify-between font-bold"><dt className="text-lg">{t.checkout.total}</dt><dd className="text-2xl">{money(o.total)}</dd></div>
          </dl>
          {saved > 0 && <p className="price mt-4 rounded-full bg-green-tint px-5 py-2.5 text-center font-semibold text-green-hover">{t.cart.save(money(saved))}</p>}
        </section>

        <div className="grid gap-5">
          <section className={`${card} grid gap-5`} aria-label={w.payment}>
            <Fact icon={address ? MapPin : Store} tint="#fff0b8" label={address ? w.deliverTo : w.pickupFrom}>{address ? <><strong>{address.recipient}</strong><br />{[address.line1, address.line2, address.city, address.state].filter(Boolean).join(", ")} <span className="price">{address.pincode}</span></> : <><strong>{settings.store_name}</strong><br />{settings.address}</>}</Fact>
            <Fact icon={o.payment_method === "cod" ? Banknote : CreditCard} tint="#d3f7e2" label={w.payment}><strong>{pickup && o.payment_method === "cod" ? t.checkout.codPickup : w.method[o.payment_method]}</strong></Fact>
          </section>
          <section className={`${card} grid gap-3`} aria-label={w.help}>
            {(over || o.status === "delivered") && <form action={reorder}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="lang" value={lang} /><button className={buttonClass("primary", "w-full")}><RotateCcw className="size-5" aria-hidden="true" />{w.reorder}</button></form>}
            {o.invoices && <Link className={buttonClass("secondary", "w-full")} href={localePath(lang, `/account/orders/${o.order_no}/invoice`)}><ReceiptText className="size-5" aria-hidden="true" />{w.invoice}</Link>}
            <a className={buttonClass("secondary", "w-full")} href={`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(`${w.title} ${o.order_no}`)}`} target="_blank" rel="noreferrer"><MessageCircle className="size-5" aria-hidden="true" />{w.help}</a>
            {(o.status === "placed" || o.status === "rx_review") && <div className="justify-self-center"><CancelOrder orderId={o.id} t={{ cancel: w.cancel, cancelSure: w.cancelSure, keep: w.keep }} errors={t.errors} /></div>}
          </section>
        </div>
      </div>
    </>
  );
}
const ICONS: Partial<Record<string, LucideIcon>> = { placed: ReceiptText, rx_review: ClipboardCheck, confirmed: BadgeCheck, packed: Package, out_for_delivery: Truck, delivered: House };
const Row = ({ k, v, good = false }: { k: string; v: string; good?: boolean }) => <div className="flex justify-between"><dt className="text-ink-soft">{k}</dt><dd className={good ? "font-semibold text-green" : ""}>{v}</dd></div>;
const Fact = ({ icon: Icon, tint, label, children }: { icon: LucideIcon; tint: string; label: string; children: React.ReactNode }) => (
  <div className="flex gap-4"><span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full" style={{ background: tint }}><Icon className="size-6" /></span><div><p className="text-sm text-ink-soft">{label}</p><p>{children}</p></div></div>
);
