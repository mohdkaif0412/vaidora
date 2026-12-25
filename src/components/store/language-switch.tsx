"use client";

import { usePathname } from "next/navigation";
import { localePath, stripLocale, type Locale } from "@/lib/i18n/config";

/** A plain link: the two languages have different <html lang>, so a full page load is right. */
export function LanguageSwitch({ lang, label }: { lang: Locale; label: string }) {
  const other: Locale = lang === "en" ? "hi" : "en";
  const href = localePath(other, stripLocale(usePathname()));
  return (
    <a href={href} style={{ fontFamily: "system-ui, sans-serif" /* one word is not worth a 250 KB Hindi font on English pages */ }} hrefLang={other} lang={other} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-2 hover:bg-green-hover sm:px-3">
      {label}
    </a>
  );
}
