import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EarlyImages } from "@/components/early-images";
import { DRAWERS } from "@/components/three/slugs";
import { DrawerStage } from "@/components/three/stage-slots";
import { Breadcrumbs } from "@/components/store/breadcrumbs";
import { Listing, ListingSkeleton } from "@/components/store/listing";
import { alternates, pageLocale } from "@/lib/page";
import { getCategories } from "@/lib/store-data";
import { themeOf } from "@/lib/themes";

export const generateStaticParams = async () => (await getCategories()).map(({ slug }) => ({ slug }));

async function load(params: PageProps<"/[lang]/category/[slug]">["params"]) {
  const { slug } = await params;
  const category = (await getCategories()).find((c) => c.slug === slug);
  if (!category) notFound();
  const { lang, t } = await pageLocale(params);
  const hi = lang === "hi";
  return { lang, t, slug, name: (hi && category.name_hi) || category.name, description: (hi && category.description_hi) || category.description };
}
export async function generateMetadata({ params }: PageProps<"/[lang]/category/[slug]">): Promise<Metadata> {
  const c = await load(params);
  return { title: c.name, description: c.description, alternates: alternates(c.lang, `/category/${c.slug}`) };
}
export default async function CategoryPage({ params, searchParams }: PageProps<"/[lang]/category/[slug]">) {
  const { lang, t, slug, name, description } = await load(params);
  const theme = themeOf(slug);
  return (
    <>
      {DRAWERS.includes(slug) && <EarlyImages src={[`/stills/${slug}.webp`]} />}
      <div className="overflow-hidden" style={{ background: `linear-gradient(100deg, ${theme.tint}, ${theme.scene})` }}>
      <div className="shell grid items-center gap-x-6 max-md:pt-6 md:min-h-60 md:grid-cols-[1fr_1.15fr]">
        <div className="md:py-10">
          <Breadcrumbs lang={lang} items={[{ name: t.nav.shop, path: "/shop" }, { name, path: `/category/${slug}` }]} />
          <h1 className="mt-4 text-4xl sm:text-5xl">{name}</h1>
          <p className="mt-3 max-w-prose text-lg">{description}</p>
        </div>
        <DrawerStage slug={slug} />
      </div>
      </div>
      <div className="shell pt-8">
        <Suspense fallback={<ListingSkeleton />}><Listing lang={lang} searchParams={searchParams} path={`/category/${slug}`} category={slug} /></Suspense>
      </div>
    </>
  );
}
