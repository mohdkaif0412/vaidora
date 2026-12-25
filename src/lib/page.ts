import "server-only";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

/** Every storefront page starts with this: check the locale, get its words. */
export async function pageLocale(params: Promise<{ lang: string }>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return { lang, t: getDictionary(lang) };
}
/** Canonical and language links for a storefront path. */
export const alternates = (lang: string, path: string) => {
  const en = path === "/" ? "/" : path;
  const hi = path === "/" ? "/hi" : `/hi${path}`;
  return { canonical: lang === "hi" ? hi : en, languages: { "en-IN": en, "hi-IN": hi, "x-default": en } };
};
