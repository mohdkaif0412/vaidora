import type { Metadata } from "next";
import { Suspense } from "react";
import { EarlyImages } from "@/components/early-images";
import { Listing, ListingSkeleton } from "@/components/store/listing";
import { alternates, pageLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/shop">): Promise<Metadata> {
  const { lang, t } = await pageLocale(params);
  return { title: t.list.all, alternates: alternates(lang, "/shop") };
}
export default async function ShopPage({ params, searchParams }: PageProps<"/[lang]/shop">) {
  const { lang, t } = await pageLocale(params);
  return (
    <div className="shell pt-10 sm:pt-14">
      <EarlyImages src={["/packs/bottle.webp", "/packs/strip.webp"]} />
      <h1 className="mb-8 text-3xl sm:text-4xl">{t.list.all}</h1>
      <Suspense fallback={<ListingSkeleton />}><Listing lang={lang} searchParams={searchParams} path="/shop" /></Suspense>
    </div>
  );
}
