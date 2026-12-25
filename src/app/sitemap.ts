import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { localePath } from "@/lib/i18n/config";
import { POLICY_SLUGS } from "@/lib/i18n/pages";
import { getCategories, getProductSlugs } from "@/lib/store-data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, products] = await Promise.all([getCategories(), getProductSlugs()]);
  const pages: { path: string; at?: string }[] = [
    ...["/", "/shop", "/upload-prescription", "/about", "/contact", "/faq"].map((path) => ({ path })), ...POLICY_SLUGS.map((s) => ({ path: `/policies/${s}` })),
    ...categories.map((c) => ({ path: `/category/${c.slug}` })), ...products.map((p) => ({ path: `/product/${p.slug}`, at: p.updated_at })),
  ];
  const url = (lang: "en" | "hi", path: string) => `${env.NEXT_PUBLIC_SITE_URL}${localePath(lang, path)}`;
  return pages.flatMap(({ path, at }) => (["en", "hi"] as const).map((lang) => ({ url: url(lang, path), ...(at && { lastModified: at }), alternates: { languages: { "en-IN": url("en", path), "hi-IN": url("hi", path) } } })));
}
