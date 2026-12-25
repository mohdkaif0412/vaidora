import { ArrowLeft, ArrowRight, BadgePercent, ClipboardCheck, ShoppingBasket } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CartRow } from "@/components/store/cart-row";
import { CategoryRail } from "@/components/store/category-rail";
import { PackArt } from "@/components/store/pack-art";
import { pickWords, ProductCard } from "@/components/store/product-card";
import { RxBadge } from "@/components/store/rx-badge";
import { buttonClass } from "@/components/ui/button";
import { getCart } from "@/lib/cart";
import { money } from "@/lib/format";
import { localePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { pageLocale } from "@/lib/page";
import { getFeatured } from "@/lib/store-data";
import { softTint } from "@/lib/themes";

export async function generateMetadata({ params }: PageProps<"/[lang]/cart">): Promise<Metadata> {
  return { title: (await pageLocale(params)).t.cart.title, robots: { index: false } };
}
export default async function CartPage({ params }: PageProps<"/[lang]/cart">) {
  const { lang, t } = await pageLocale(params);
  return (
    <div className="shell pt-8 sm:pt-12">
      <Suspense fallback={<div className="min-h-[70vh]"><h1 className="text-4xl">{t.cart.title}</h1></div>}><Cart lang={lang} /></Suspense>
    </div>
  );
}

async function Cart({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);
  const w = t.cart;
  const [lines, featured] = await Promise.all([getCart(), getFeatured()]);
  const inCart = new Set(lines.map((l) => l.id));
  // Featured products are never prescription medicines, so this can't promote one.
  const extras = featured.filter((p) => !inCart.has(p.id)).slice(0, 4);
  const suggestions = extras.length > 0 && (
    <section aria-labelledby="also" className="mt-16 sm:mt-20">
      <h2 id="also" className="text-2xl sm:text-3xl">{lines.length ? w.also : t.story.featured}</h2>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 max-lg:md:[&>li:nth-child(4)]:hidden">{extras.map((p) => <ProductCard key={p.id} heading="h3" p={p} lang={lang} t={t} />)}</ul>
    </section>
  );

  if (!lines.length) return (
    <>
      <div className="grid justify-items-center gap-3 rounded-lg bg-[#ffd449] px-6 py-14 text-center sm:py-20">
        <span className="mb-3 grid size-24 place-items-center rounded-full bg-white shadow-card"><ShoppingBasket className="size-11 text-green" strokeWidth={1.8} aria-hidden="true" /></span>
        <h1 className="text-3xl sm:text-4xl">{w.empty}</h1><p className="text-lg">{w.emptyNote}</p>
        <Link href={localePath(lang, "/shop")} className={buttonClass("primary", "mt-4")}>{w.browse}</Link>
      </div>
      <div className="mt-8"><CategoryRail lang={lang} current="none" /></div>
      {suggestions}
    </>
  );

  const total = lines.reduce((s, l) => s + l.price * l.qty, 0), mrp = lines.reduce((s, l) => s + l.mrp * l.qty, 0);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const blocked = lines.some((l) => l.available < l.qty);
  const checkout = (extra: string) => blocked
    ? <span aria-disabled="true" className={buttonClass("primary", `opacity-60 ${extra}`)}>{w.checkout}</span>
    : <Link href={localePath(lang, "/checkout")} className={buttonClass("primary", extra)}>{w.checkout}<ArrowRight className="size-5" aria-hidden="true" /></Link>;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h1 className="flex flex-wrap items-center gap-3 text-4xl">{w.title} <span className="price rounded-full bg-green-tint px-3.5 py-1.5 font-sans text-base font-bold tracking-normal text-green-hover">{w.count(count)}</span></h1>
        <Link href={localePath(lang, "/shop")} className="inline-flex min-h-11 items-center gap-2 font-semibold underline decoration-coral decoration-2 underline-offset-4"><ArrowLeft className="size-5" aria-hidden="true" />{w.more}</Link>
      </div>

      <div data-checkout className="mt-7 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_372px] lg:gap-8">
        <ul className="grid gap-4">
          {lines.map((l) => {
            const name = l.name.replace(/\s*\(Demo\)$/, ""), brand = l.brands.name;
            const short = l.available < l.qty;
            return (
              <li key={l.id} className={`grid grid-cols-[104px_minmax(0,1fr)] overflow-hidden rounded-lg bg-white shadow-card sm:grid-cols-[172px_minmax(0,1fr)] ${short ? "ring-2 ring-danger" : ""}`}>
                <div className="relative overflow-hidden" style={{ background: `radial-gradient(circle at 50% 45%, ${softTint(l.label_colour, 9)} 0 34%, ${softTint(l.label_colour, 28)} 100%)` }}>
                  <PackArt eager kind={l.pack_type_3d} colour={l.label_colour} name={l.name} form={l.form} className="absolute! inset-x-[-24%] top-1/2 sm:inset-x-[-10%] -translate-y-1/2" />
                </div>
                <div className="flex min-w-0 flex-col gap-4 p-4 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-green">{brand}{l.name !== name && <span className="font-normal text-ink-soft"> · Demo</span>}</p>
                      <h2 className="font-sans text-lg leading-snug font-semibold tracking-normal"><Link className="underline-offset-4 hover:underline" href={localePath(lang, `/product/${l.slug}`)}>{name.startsWith(brand) ? name.slice(brand.length).trim() : name}</Link></h2>
                      <p className="mt-0.5 text-sm text-ink-soft">{l.pack_size}</p>
                      {l.schedule !== "OTC" && <p className="mt-2.5"><RxBadge schedule={l.schedule} t={t.product} /></p>}
                    </div>
                    <p className="price leading-tight sm:text-right"><span className="text-xl font-bold sm:text-2xl">{money(l.price * l.qty)}</span>{l.price < l.mrp && <span className="text-sm text-ink-soft max-sm:ml-2 sm:block"><span className="sr-only">{t.product.mrp} </span><s>{money(l.mrp * l.qty)}</s></span>}</p>
                  </div>
                  {short && <p className="rounded-md bg-danger-tint px-3 py-2 font-medium text-danger">{w.unavailable}</p>}
                  <div className="mt-auto"><CartRow productId={l.id} name={l.name} qty={l.qty} max={Math.max(1, l.available)} t={pickWords(t)} remove={w.remove} errors={t.errors} /></div>
                </div>
              </li>
            );
          })}
        </ul>

        <aside aria-labelledby="summary" className="grid gap-4 lg:sticky lg:top-6">
          <div className="overflow-hidden rounded-lg bg-white shadow-card">
            {mrp > total && <p className="price flex items-center gap-2.5 bg-green px-6 py-3.5 font-semibold text-white"><BadgePercent className="size-6 shrink-0 text-amber" aria-hidden="true" />{w.save(money(mrp - total))}</p>}
            <div className="grid gap-5 p-6">
              <h2 id="summary" className="text-xl">{w.summary}</h2>
              <dl className="price grid gap-3">
                {mrp > total && <><div className="flex justify-between"><dt className="text-ink-soft">{w.mrpTotal}</dt><dd>{money(mrp)}</dd></div>
                  <div className="flex justify-between"><dt className="text-ink-soft">{w.offMrp}</dt><dd className="font-semibold text-green">−{money(mrp - total)}</dd></div></>}
                <div className="flex items-baseline justify-between border-t-2 border-dashed border-mist pt-4 font-semibold"><dt className="text-lg">{w.subtotal}</dt><dd className="font-sans text-3xl font-bold">{money(total)}</dd></div>
              </dl>
              {checkout("w-full min-h-14 text-lg max-lg:hidden")}
              <p className="text-sm text-ink-soft">{w.feeNote}</p>
            </div>
          </div>
          {lines.some((l) => l.schedule !== "OTC") && (
            <div className="flex gap-4 rounded-lg bg-amber-tint p-5"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-amber"><ClipboardCheck className="size-6" aria-hidden="true" /></span><div><p className="font-semibold">{w.rxTitle}</p><p className="mt-0.5">{w.rxNote}</p></div></div>
          )}
        </aside>
      </div>
      {suggestions}

      <div data-cart-bar className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-mist bg-white px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-10px_24px_-16px_rgb(10_42_31/0.4)] lg:hidden">
        <p className="price leading-tight"><span className="text-sm text-ink-soft">{w.subtotal}</span><br /><span className="text-xl font-bold">{money(total)}</span></p>{checkout("px-6!")}
      </div>
    </>
  );
}
