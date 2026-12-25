import type { Metadata } from "next";
import { Suspense } from "react";
import { EarlyImages } from "@/components/early-images";
import { Listing, ListingSkeleton } from "@/components/store/listing";
import { pageLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/search">): Promise<Metadata> {
  return { title: (await pageLocale(params)).t.search.submit, robots: { index: false, follow: true } };
}
export default async function SearchPage({ params, searchParams }: PageProps<"/[lang]/search">) {
  const { lang, t } = await pageLocale(params);
  return (
    <div className="shell pt-10 sm:pt-14">
      <EarlyImages src={["/packs/bottle.webp", "/packs/strip.webp"]} />
      <h1 className="mb-8 text-3xl sm:text-4xl">{t.search.submit}</h1>
      <Suspense fallback={<ListingSkeleton />}><Listing lang={lang} searchParams={searchParams} path="/search" /></Suspense>
    </div>
  );
}
