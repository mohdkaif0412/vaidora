import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddToCart } from "@/components/store/add-to-cart";
import { Breadcrumbs } from "@/components/store/breadcrumbs";
import { JsonLd } from "@/components/store/json-ld";
import { PincodeCheck } from "@/components/store/pincode-check";
import { Price } from "@/components/store/price";
import { pickWords } from "@/components/store/product-card";
import { ReminderForm } from "@/components/store/reminder-form";
import { RxBadge } from "@/components/store/rx-badge";
import { ProductStage } from "@/components/three/stage-slots";
import { buttonClass } from "@/components/ui/button";
import { getUser } from "@/lib/auth";
import { env } from "@/lib/env";
import { money, rupees } from "@/lib/format";
import { localePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { alternates, pageLocale } from "@/lib/page";
import { getAlternatives, getProduct, getProductSlugs, getSettings, imageUrl, type Product } from "@/lib/store-data";
import { publicClient } from "@/lib/supabase/server";
import { connection } from "next/server";

export const generateStaticParams = async () => (await getProductSlugs()).map(({ slug }) => ({ slug }));

async function load(params: PageProps<"/[lang]/product/[slug]">["params"]) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  return { ...(await pageLocale(params)), product };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/product/[slug]">): Promise<Metadata> {
  const { lang, product: p } = await load(params);
  const description = [p.composition, p.pack_size, p.manufacturer].filter(Boolean).join(". ");
  return { title: p.name, description, alternates: alternates(lang, `/product/${p.slug}`) };
}

export default async function ProductPage({ params }: PageProps<"/[lang]/product/[slug]">) {
  const { lang, t, product: p } = await load(params);
  const w = t.product;
  const hi = lang === "hi";
  const alternativesList = p.composition_key ? await getAlternatives(p.id, p.composition_key, p.form) : [];
  const category = { name: (hi && p.categories.name_hi) || p.categories.name, path: `/category/${p.categories.slug}` };
  const facts = [[w.composition, p.composition], [w.manufacturer, p.manufacturer], [w.pack, p.pack_size], [w.form, t.forms[p.form] ?? p.form]].filter(([, v]) => v);
  return (
    <div className="shell pt-6">
      <Breadcrumbs lang={lang} items={[category, { name: p.name, path: `/product/${p.slug}` }]} />
      <div className="mt-4 grid gap-8 lg:grid-cols-2 lg:gap-16">
        <div className="lg:sticky lg:top-6 lg:self-start">
          <ProductStage product={p} hint={w.rotate} />
          {p.product_images.length > 0 && (
            <ul aria-label={w.photos} className="mt-4 grid grid-cols-4 gap-3">
              {p.product_images.map((im) => (
                <li key={im.path} className="relative aspect-square overflow-hidden rounded-md border border-mist bg-white">
                  <a href={imageUrl(im.path)} target="_blank" rel="noreferrer"><Image src={imageUrl(im.path)} alt={im.alt || p.name} fill sizes="140px" className="object-contain p-1" /></a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="grid content-start gap-6">
          <div className="grid justify-items-start gap-3">
            <RxBadge schedule={p.schedule} t={w} />
            <h1 className="text-3xl">{p.name}</h1>
            <p className="text-lg text-ink-soft">{[p.composition, p.pack_size].filter(Boolean).join(", ")}</p>
          </div>
          <div>
            <Price large price={p.price} mrp={p.mrp} mrpLabel={w.mrp} off={w.off} />
            <p className="mt-1 text-sm text-ink-soft">{w.inclusive}</p>
          </div>
          {p.schedule === "X" ? (
            <div className="grid justify-items-start gap-4 border-l-3 border-coral pl-5">
              <p className="text-lg font-semibold">{w.visit}</p><p>{w.visitNote}</p>
              <Link href={localePath(lang, "/contact")} className={buttonClass()}>{t.nav.contact}</Link>
            </div>
          ) : (<>
            {p.schedule !== "OTC" && <p className="border-l-3 border-coral pl-5">{w.rxNote}</p>}
            <Suspense fallback={<div className="h-32" />}><Buy product={p} lang={lang} /></Suspense>
            <PincodeCheck t={{ pincode: w.pincode, check: w.check, pinNo: w.pinNo, pinBad: w.pinBad }} lang={lang} />
          </>)}
          <section aria-labelledby="details" className="border-t border-mist pt-8">
            <h2 id="details" className="text-xl">{w.details}</h2>
            <dl className="mt-4 divide-y divide-mist">
              {facts.map(([k, v]) => <div key={k} className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]"><dt className="text-ink-soft">{k}</dt><dd>{v}</dd></div>)}
            </dl>
          </section>
          {([[w.usage, (hi && p.usage_info_hi) || p.usage_info], [w.storage, (hi && p.storage_hi) || p.storage]] as const).map(([title, body]) => body && (
            <section key={title}><h2 className="text-xl">{title}</h2><p className="mt-2 max-w-prose">{body}</p></section>
          ))}
          {p.schedule !== "X" && <Suspense><Reminder productId={p.id} lang={lang} slug={p.slug} /></Suspense>}
        </div>
      </div>
      {alternativesList.length > 0 && (
        <section aria-labelledby="alt" className="mt-20 border-t border-mist pt-12">
          <h2 id="alt" className="text-2xl">{w.alternatives}</h2>
          <p className="mt-2 font-medium text-amber-ink">{w.altWarning}</p>
          <ul className="mt-6 max-w-3xl divide-y divide-mist border-y border-mist">
            {alternativesList.map((a) => (
              <li key={a.id} className="flex items-baseline justify-between gap-6 py-4">
                <div><Link className="font-semibold underline-offset-4 hover:underline" href={localePath(lang, `/product/${a.slug}`)}>{a.name}</Link><p className="text-sm text-ink-soft">{a.brands.name}, {a.pack_size}</p></div>
                <p className="price font-semibold">{money(a.price)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

const getStock = async (id: string) => {
  await connection();
  const { data, error } = await publicClient().from("product_stock").select("available").eq("product_id", id).maybeSingle();
  if (error) throw error;
  return data?.available ?? 0;
};

async function Buy({ product: p, lang }: { product: Product; lang: Locale }) {
  const t = getDictionary(lang);
  const w = t.product;
  const [available, settings] = await Promise.all([getStock(p.id), getSettings()]);
  return (
    <div className="grid gap-4">
      <p className={available ? "font-medium" : "font-semibold text-danger"}>{available === 0 ? w.out : available <= 5 ? w.low(available) : w.inStock}</p>
      {available > 0 && <AddToCart productId={p.id} name={p.name} max={available} cartHref={localePath(lang, "/cart")} t={pickWords(t)} errors={t.errors} />}
      <JsonLd data={{
        "@type": "Product", name: p.name, description: p.composition ?? p.pack_size, category: p.categories.name, brand: { "@type": "Brand", name: p.brands.name },
        ...(p.product_images.length && { image: p.product_images.map((i) => imageUrl(i.path)) }),
        offers: { "@type": "Offer", price: rupees(p.price), priceCurrency: "INR", url: `${env.NEXT_PUBLIC_SITE_URL}${localePath(lang, `/product/${p.slug}`)}`, availability: `https://schema.org/${available ? "InStock" : "OutOfStock"}`, seller: { "@type": "Pharmacy", name: settings.store_name } },
      }} />
    </div>
  );
}

async function Reminder({ productId, lang, slug }: { productId: string; lang: Locale; slug: string }) {
  const { product: w, errors } = getDictionary(lang);
  if (!(await getUser())) return null;
  return <ReminderForm productId={productId} t={{ remind: w.remind, every: w.every, days: w.days, remindSet: w.remindSet, remindSave: w.remindSave }} errors={errors} key={slug} />;
}
