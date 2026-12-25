"use client";

import { Banknote, Bike, Check, CreditCard, FileText, MapPin, Plus, Store, TicketPercent, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { money } from "@/lib/format";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { ShopDictionary } from "@/lib/i18n/shop-en";
import { getQuote, placeOrder, type Quote } from "@/lib/shop-actions";
import { softTint } from "@/lib/themes";
import { AddressForm } from "./address-form";
import { PackArt } from "./pack-art";
import { RxUploader } from "./rx-uploader";

type Address = { id: string; recipient: string; phone: string; line1: string; line2: string | null; city: string; state: string; pincode: string };
type Props = {
  lang: Locale; t: ShopDictionary["checkout"]; upload: ShopDictionary["upload"]; errors: Record<string, string>; addresses: Address[]; online: boolean; store: string;
  lines: { id: string; name: string; qty: number; price: number; rx: boolean; form: string; kind: React.ComponentProps<typeof PackArt>["kind"]; colour: string }[]; saving: string | null; prescriptions: { id: string; label: string }[]; supabase: { url: string; anonKey: string };
};

export function CheckoutForm({ lang, t, upload, errors, addresses, online, store, lines, prescriptions, supabase, saving }: Props) {
  const router = useRouter();
  const [fulfilment, setFulfilment] = useState<"delivery" | "pickup">("delivery");
  const [picked, setPicked] = useState<string>();
  const [adding, setAdding] = useState(false);
  const [payment, setPayment] = useState<"cod" | "razorpay">("cod");
  const [coupon, setCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string>();
  const [rxIds, setRxIds] = useState<string[]>([]);
  const [quote, setQuote] = useState<Quote>();
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  // One key per visit, so a double click or a retry after a dropped connection can't order twice.
  const key = useRef<string>(undefined);
  const latest = useRef(0);

  const addressId = fulfilment === "delivery" ? (picked ?? addresses[0]?.id ?? null) : null;
  const rxLines = lines.filter((l) => l.rx);
  const needsAddress = fulfilment === "delivery" && !addressId;

  useEffect(() => {
    const turn = ++latest.current;
    // Until there is an address, price the basket as a pickup and leave delivery open.
    void getQuote({ fulfilment: needsAddress ? "pickup" : fulfilment, payment: needsAddress ? "cod" : payment, addressId, coupon }).then((r) => {
      if (turn !== latest.current) return;
      if (r.error !== undefined) {
        if (r.error.startsWith("COUPON")) { setCouponError(errors[r.error]); setCoupon(null); return; }
        setQuote(undefined);
        setError(errors[r.error] ?? errors.UNKNOWN);
      } else { setQuote(r.quote); setError(undefined); }
    });
  }, [fulfilment, payment, addressId, coupon, needsAddress, errors]);

  const submit = () => start(async () => {
    const missing = needsAddress ? ["step-address", errors.ADDRESS_REQUIRED] : rxLines.length && !rxIds.length ? ["step-rx", t.rxMissing] : null;
    if (missing) {
      setError(missing[1]);
      document.getElementById(missing[0])?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      return;
    }
    if (!quote) return;
    key.current ??= crypto.randomUUID();
    const r = await placeOrder({ fulfilment, payment, addressId, coupon, prescriptionIds: rxIds, expectedTotal: quote.total, key: key.current });
    if (r.error !== undefined) {
      setError(errors[r.error] ?? errors.UNKNOWN);
      if (r.error === "TOTAL_CHANGED") router.refresh();
      return;
    }
    router.replace(localePath(lang, `/account/orders/${r.orderNo}?new=1${payment === "razorpay" && !rxLines.length ? "&pay=1" : ""}`));
  });

  const steps = ["how", ...(fulfilment === "delivery" ? ["address"] : []), ...(rxLines.length ? ["rx"] : []), "payment"];
  const no = (k: string) => steps.indexOf(k) + 1;
  const note = "flex gap-3 rounded-md bg-green-tint p-4";
  return (
    <div data-checkout className="mt-7 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
      <div className="grid gap-5">
        <Step n={no("how")} title={t.how}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Choice name="fulfilment" icon={Bike} tint="#cdf4f3" title={t.delivery} hint={t.deliveryHint} checked={fulfilment === "delivery"} onChange={() => setFulfilment("delivery")} />
            <Choice name="fulfilment" icon={Store} tint="#ffe0ea" title={t.pickup} hint={t.pickupHint} checked={fulfilment === "pickup"} onChange={() => setFulfilment("pickup")} />
          </div>
          {fulfilment === "pickup" && <p className={`${note} mt-4`}><MapPin className="mt-0.5 size-5 shrink-0 text-green" aria-hidden="true" /><span>{t.pickupNote} <strong>{store}</strong></span></p>}
        </Step>

        {fulfilment === "delivery" && (
          <Step id="step-address" n={no("address")} title={t.address}>
            <div className="grid gap-3">
              {addresses.map((a) => (
                <Choice key={a.id} name="address" icon={MapPin} tint="#fff0b8" title={a.recipient} checked={addressId === a.id} onChange={() => setPicked(a.id)}
                  hint={<>{[a.line1, a.line2, a.city, a.state].filter(Boolean).join(", ")} <span className="price">{a.pincode}</span><br /><span className="price">{a.phone}</span></>} />
              ))}
              {adding || !addresses.length
                ? <AddressForm t={t} errors={errors} onSaved={(id) => { setPicked(id); setAdding(false); }} onCancel={addresses.length ? () => setAdding(false) : undefined} />
                : <button type="button" onClick={() => setAdding(true)} className="inline-flex min-h-14 items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line-strong font-semibold text-green hover:border-green hover:bg-green-tint"><Plus className="size-5" aria-hidden="true" />{t.newAddress}</button>}
            </div>
          </Step>
        )}

        {rxLines.length > 0 && (
          <Step id="step-rx" n={no("rx")} title={t.rx}>
            <div className="rounded-md bg-amber-tint p-4">
              <p>{t.rxNote}</p>
              <ul className="mt-1.5 grid gap-1 font-semibold">{rxLines.map((l) => <li key={l.id} className="flex items-center gap-2"><span aria-hidden="true" className="size-2 rounded-full bg-coral" />{l.name}</li>)}</ul>
            </div>
            <p className="mt-5 mb-3">{t.rxPick}</p>
            <div className="grid gap-3">
              {prescriptions.map((p) => <Choice key={p.id} type="checkbox" name="rx" icon={FileText} tint="#d3f7e2" title={p.label} checked={rxIds.includes(p.id)} onChange={() => setRxIds((ids) => (ids.includes(p.id) ? ids.filter((x) => x !== p.id) : [...ids, p.id]))} />)}
              <RxUploader t={upload} url={supabase.url} anonKey={supabase.anonKey} onDone={(id) => { setRxIds((ids) => [...ids, id]); setError(undefined); }} />
            </div>
          </Step>
        )}

        <Step n={no("payment")} title={t.payment}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Choice name="payment" icon={Banknote} tint="#d3f7e2" title={fulfilment === "pickup" ? t.codPickup : t.cod} hint={fulfilment === "pickup" ? t.codPickupHint : t.codHint} checked={payment === "cod"} onChange={() => setPayment("cod")} />
            <Choice name="payment" icon={CreditCard} tint="#dbe9ff" title={t.online} hint={!online ? t.onlineOff : rxLines.length ? t.rxPay : t.onlineNote} disabled={!online} checked={payment === "razorpay"} onChange={() => setPayment("razorpay")} />
          </div>
        </Step>
      </div>

      <aside aria-labelledby="summary" className="rounded-lg bg-white shadow-card lg:sticky lg:top-6">
        {saving && <p className="price rounded-t-lg bg-green px-6 py-3.5 font-semibold text-white">{saving}</p>}
        <div className="grid gap-5 p-6">
          <div className="flex items-center justify-between"><h2 id="summary" className="text-xl">{t.summary}</h2><Link href={localePath(lang, "/cart")} aria-label={`${t.edit}: ${t.summary}`} className="inline-flex min-h-11 items-center font-semibold underline decoration-coral decoration-2 underline-offset-4">{t.edit}</Link></div>
          <ul className="grid gap-3">
            {lines.map((l) => (
              <li key={l.id} className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3.5">
                <span className="relative size-16 overflow-hidden rounded-md" style={{ background: softTint(l.colour, 20) }}><PackArt eager kind={l.kind} colour={l.colour} name={l.name} form={l.form} className="absolute! inset-[-12%]" /></span>
                <span className="leading-snug">{l.name.replace(/\s*\(Demo\)$/, "")}<span className="price block text-sm text-ink-soft">× {l.qty}</span></span>
                <span className="price font-semibold">{money(l.price * l.qty)}</span>
              </li>
            ))}
          </ul>
          <form className="grid gap-2 border-t border-mist pt-5" action={(f) => { const c = String(f.get("coupon")).trim(); setCouponError(undefined); if (c) setCoupon(c.toUpperCase()); }}>
            {coupon ? (
              <p className="flex items-center justify-between gap-3 rounded-full bg-green-tint py-1.5 pr-1.5 pl-5"><span className="flex items-center gap-2 font-bold"><TicketPercent className="size-5 text-green" aria-hidden="true" />{coupon}</span><button type="button" aria-label={t.removeCoupon} className="grid size-10 place-items-center rounded-full bg-white hover:bg-danger-tint" onClick={() => setCoupon(null)}><X className="size-4" strokeWidth={2.6} aria-hidden="true" /></button></p>
            ) : (<>
              <label htmlFor="coupon" className="font-semibold">{t.coupon}</label>
              <div className="flex items-center rounded-full border-2 border-mist bg-white pr-1.5 focus-within:border-green">
                <TicketPercent className="ml-4 size-5 shrink-0 text-green" aria-hidden="true" />
                <input id="coupon" name="coupon" autoComplete="off" maxLength={20} aria-describedby="coupon-note" className="min-h-12 w-full min-w-0 bg-transparent px-3 font-semibold uppercase outline-none" /><button className="min-h-10 rounded-full bg-ink px-5 font-semibold text-white hover:bg-green">{t.applyCoupon}</button>
              </div>
            </>)}
            <p id="coupon-note" role="status" className={couponError ? "text-sm font-medium text-danger" : "text-sm text-ink-soft"}>{couponError ?? t.couponNote}</p>
          </form>
          <dl className="price grid gap-2.5 border-t border-mist pt-5" aria-live="polite">
            <Row k={t.subtotal} v={quote ? money(quote.subtotal) : "…"} />
            {quote && quote.discount > 0 && <Row k={t.discount} v={`−${money(quote.discount)}`} good />}
            {fulfilment === "delivery" && <Row k={t.fee} v={needsAddress ? t.feeLater : !quote ? "…" : quote.delivery_fee ? money(quote.delivery_fee) : t.free} good={Boolean(quote) && !needsAddress && quote!.delivery_fee === 0} />}
            <div className="mt-1.5 flex items-baseline justify-between border-t-2 border-dashed border-mist pt-4 font-semibold"><dt className="text-lg">{t.total}</dt><dd data-testid="total" className="text-3xl font-bold">{quote ? money(quote.total) : "…"}</dd></div>
            {quote && <div className="flex gap-1 text-sm text-ink-soft"><dt>{t.tax}</dt><dd>{money(quote.tax)}</dd></div>}
          </dl>
          {/* One block: inside the summary on wide screens, fixed to the bottom edge on phones. */}
          <div data-cart-bar className="grid gap-3 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-30 max-lg:border-t max-lg:border-mist max-lg:bg-white max-lg:px-5 max-lg:pt-3 max-lg:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-lg:shadow-[0_-10px_24px_-16px_rgb(10_42_31/0.4)]">
            <FormError>{error}</FormError>
            <div className="flex items-center justify-between gap-4">
              <p aria-hidden="true" className="price leading-tight lg:hidden"><span className="text-sm text-ink-soft">{t.total}</span><br /><span className="text-xl font-bold">{quote ? money(quote.total) : "…"}</span></p>
              <Button onClick={submit} disabled={pending || !quote} className="lg:min-h-14 lg:w-full lg:text-lg">{pending ? t.placing : t.place}</Button>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

const Step = ({ id, n, title, children }: { id?: string; n: number; title: string; children: React.ReactNode }) => (
  <section id={id} aria-label={title} className="scroll-mt-6 rounded-lg bg-white p-5 shadow-card sm:p-7">
    <h2 className="mb-5 flex items-center gap-3.5 text-xl sm:text-2xl"><span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-amber font-sans text-lg font-bold tracking-normal">{n}</span>{title}</h2>{children}
  </section>
);
/** A large option card. The real radio or checkbox covers it invisibly, so touch, keyboards and screen readers all reach it. */
function Choice({ icon: Icon, tint, title, hint, type = "radio", ...input }: { icon: LucideIcon; tint: string; title: string; hint?: React.ReactNode } & Pick<React.ComponentProps<"input">, "name" | "checked" | "onChange" | "disabled" | "type">) {
  return (
    <label className="relative flex cursor-pointer items-start gap-4 rounded-lg border-2 border-mist bg-white p-4 transition-colors hover:border-line-strong has-checked:border-green has-checked:bg-porcelain has-disabled:cursor-not-allowed has-disabled:border-mist has-disabled:bg-porcelain has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-coral">
      <input type={type} className="peer absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed" {...input} />
      <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full peer-disabled:opacity-50" style={{ background: tint }}><Icon className="size-6" /></span>
      <span className="min-w-0 flex-1 pt-0.5"><span className="block font-semibold">{title}</span>{hint && <span className="mt-0.5 block text-sm text-ink-soft">{hint}</span>}</span>
      <span aria-hidden="true" className={`mt-0.5 grid size-6 shrink-0 place-items-center border-2 border-line-strong text-transparent peer-checked:border-green peer-checked:bg-green peer-checked:text-white peer-disabled:opacity-40 ${type === "radio" ? "rounded-full" : "rounded-sm"}`}><Check className="size-4" strokeWidth={3.5} /></span>
    </label>
  );
}
const Row = ({ k, v, good = false }: { k: string; v: string; good?: boolean }) => <div className="flex justify-between"><dt className="text-ink-soft">{k}</dt><dd className={good ? "font-semibold text-green" : ""}>{v}</dd></div>;
