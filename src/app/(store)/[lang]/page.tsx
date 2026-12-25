import { FileUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/store/json-ld";
import { ProductCard } from "@/components/store/product-card";
import { SearchBox } from "@/components/store/search-box";
import { DRAWERS } from "@/components/three/slugs";
import { StageSlot } from "@/components/three/slots-client";
import { Still } from "@/components/three/still";
import { StoryDriver } from "@/components/three/story-driver";
import { buttonClass } from "@/components/ui/button";
import { env } from "@/lib/env";
import { localePath } from "@/lib/i18n/config";
import { alternates, pageLocale } from "@/lib/page";
import { themeOf } from "@/lib/themes";
import { getBanners, getCategories, getFeatured, getHours, getSettings } from "@/lib/store-data";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  return { alternates: alternates((await pageLocale(params)).lang, "/") };
}

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang, t } = await pageLocale(params);
  const [categories, settings, hours, featured, banners] = await Promise.all([getCategories(), getSettings(), getHours(), getFeatured(), getBanners()]);
  const hi = lang === "hi";
  const s = t.story;
  const shelves = DRAWERS.flatMap((slug) => categories.find((c) => c.slug === slug) ?? []);
  return (
    <>
      <JsonLd data={{
        "@type": "Pharmacy", "@id": `${env.NEXT_PUBLIC_SITE_URL}/#store`, name: settings.store_name, url: env.NEXT_PUBLIC_SITE_URL, image: `${env.NEXT_PUBLIC_SITE_URL}/stills/hero.webp`, telephone: settings.phone, email: settings.email, hasMap: settings.map_url, currenciesAccepted: "INR",
        address: { "@type": "PostalAddress", streetAddress: settings.address, addressRegion: settings.state, addressCountry: "IN" },
        openingHoursSpecification: hours.map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: h.days === "Sun" ? ["Sunday"] : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: h.open, closes: h.close })),
      }} />
      <div className="story relative">
        <div className="stage-only sticky top-0 -mb-[100svh] h-svh">
          <StageSlot data={{ scene: "home" }} className="h-full w-full overflow-hidden">
            <Still name="hero" priority className="absolute top-[4%] left-1/2 h-[50%] w-auto max-w-none -translate-x-1/2 object-contain min-[900px]:top-0 min-[900px]:left-[73%] min-[900px]:h-full" />
          </StageSlot>
          <div className="story-scrim" />
        </div>
        <StoryDriver />

        <Scene first color="#ffd449">
          <h1 className="text-[2.125rem]/[1.08] sm:text-5xl/[1.04]">{t.home.title}</h1>
          <p className="mt-4 max-w-[46ch] max-[899px]:hidden min-[900px]:mt-6 min-[900px]:text-lg">{t.home.lead}</p>
          <div data-hero-search className="mt-6 grid max-w-xl grid-cols-[minmax(0,1fr)] gap-3 min-[900px]:mt-9">
            <SearchBox large lang={lang} t={t.search} rx={t.product.rx} />
            <div className="flex flex-wrap items-center gap-x-3">
              <Link href={localePath(lang, "/upload-prescription")} className={buttonClass("secondary")}><FileUp className="size-5" aria-hidden="true" />{t.nav.upload}</Link>
              <Link href={localePath(lang, "/shop")} className={buttonClass("quiet")}>{s.browseAll}</Link>
            </div>
          </div>
          <Still only name="hero" className="mt-10 h-auto w-full max-w-lg" />
        </Scene>

        <Scene still="open" color="#c9f3ff"><h2 className="text-3xl sm:text-4xl">{s.open}</h2><p className="mt-4 max-w-[42ch] text-lg">{s.openBody}</p></Scene>

        {shelves.map((c) => (
          <Scene key={c.id} still={c.slug} color={themeOf(c.slug).scene}>
            <h2 className="text-3xl sm:text-4xl">{(hi && c.name_hi) || c.name}</h2>
            <p className="mt-3 max-w-[42ch] text-lg">{(hi && c.description_hi) || c.description}</p>
            <Link href={localePath(lang, `/category/${c.slug}`)} className={buttonClass("primary", "mt-7")} aria-label={`${s.see}: ${(hi && c.name_hi) || c.name}`}>{s.see}</Link>
          </Scene>
        ))}

        <Scene still="prescription" color="#b4f0cf">
          <h2 className="text-2xl sm:text-4xl">{s.rxTitle}</h2>
          <ol className="mt-4 grid max-w-[44ch] gap-2.5 min-[900px]:mt-6 min-[900px]:gap-4">
            {t.home.steps.map(([title, body], i) => (
              <li key={title} className="grid grid-cols-[1.75rem_1fr]"><span aria-hidden="true" className="font-display text-xl font-bold text-coral-ink">{i + 1}</span><div><h3 className="font-sans text-base font-semibold tracking-normal">{title}</h3><p>{body}</p></div></li>
            ))}
          </ol>
          <Link href={localePath(lang, "/upload-prescription")} className={buttonClass("primary", "mt-7")}>{s.rxCta}</Link>
        </Scene>

        <Scene still="parcel" color="#ffd449">
          <h2 className="text-3xl sm:text-4xl">{s.parcelTitle}</h2><p className="mt-4 max-w-[42ch] text-lg">{s.parcelBody}</p>
          <Link href={localePath(lang, "/policies/delivery")} className={buttonClass("secondary", "mt-7")}>{s.parcelCta}</Link>
        </Scene>

        <Scene still="visit" color="#ffc6d9">
          <h2 className="text-3xl sm:text-4xl">{s.visitTitle}</h2>
          <address className="mt-4 text-lg not-italic">{settings.address}</address>
          <dl className="price mt-3 text-lg">{hours.map((h) => <div key={h.days} className="flex gap-4"><dt className="min-w-28">{t.footer.days[h.days] ?? h.days}</dt><dd>{h.open} – {h.close}</dd></div>)}</dl>
          <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-1">
            <a href={`https://wa.me/${settings.whatsapp}`} target="_blank" rel="noreferrer" className={buttonClass()}>{s.whatsapp}</a>
            <a href={settings.map_url} target="_blank" rel="noreferrer" className={buttonClass("quiet")}>{t.footer.map}</a>
          </div>
        </Scene>
      </div>

      {(featured.length > 0 || banners.length > 0) && (
        <section aria-labelledby="featured" className="relative z-10 border-t border-mist bg-porcelain">
          <div className="shell pt-16 sm:pt-20">
            {banners.map((b) => {
              const href = b.products ? `/product/${b.products.slug}` : b.categories ? `/category/${b.categories.slug}` : null;
              const title = (hi && b.title_hi) || b.title;
              return <div key={b.id} className="mb-10 border-l-3 border-coral pl-5"><h2 className="text-xl">{href ? <Link className="underline-offset-4 hover:underline" href={localePath(lang, href)}>{title}</Link> : title}</h2>{b.body && <p className="mt-1 text-ink-soft">{(hi && b.body_hi) || b.body}</p>}</div>;
            })}
            <h2 id="featured" className="text-2xl sm:text-3xl">{s.featured}</h2>
            <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">{featured.map((p) => <ProductCard key={p.id} heading="h3" p={p} lang={lang} t={t} />)}</ul>
          </div>
        </section>
      )}
    </>
  );
}

/** One screen of the story. The text is ordinary HTML; clicks beside it fall through to the drawers behind. */
function Scene({ children, still, color, first = false }: { children: React.ReactNode; still?: string; color: string; first?: boolean }) {
  return (
    <section data-scene={color} style={{ "--tint": color } as React.CSSProperties} className={`pointer-events-none relative z-10 flex items-end min-[900px]:items-center min-[900px]:pb-0 ${first ? "min-h-[calc(100svh-8rem)] pb-6" : "min-h-[125svh] pb-[17svh]"}`}>
      <div className="shell"><div className="pointer-events-auto max-w-xl max-[899px]:bg-(--scene) max-[899px]:shadow-[0_-10px_18px_14px_var(--scene)] min-[900px]:max-w-[30rem]">{children}{still && <Still only name={still} className="mt-8 h-auto w-full max-w-lg" />}</div></div>
    </section>
  );
}
