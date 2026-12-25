import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { fontVariables } from "@/app/fonts";
import "@/app/globals.css";
import { Footer } from "@/components/store/footer";
import { Stage } from "@/components/three/stage";
import { DRAWERS } from "@/components/three/slugs";
import { Header } from "@/components/store/header";
import { env } from "@/lib/env";
import { isLocale, locales } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getCategories } from "@/lib/store-data";

export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
  title: { default: "Vaidora | Medical store", template: "%s | Vaidora" },
  description: "Everyday care, vitamins, devices and pharmacist-checked prescription medicines, delivered or ready for pickup.",
  openGraph: { siteName: "Vaidora", type: "website", locale: "en_IN" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#00824E" };
export const generateStaticParams = () => locales.map((lang) => ({ lang }));

export default async function StoreLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);
  const names = new Map((await getCategories()).map((c) => [c.slug, (lang === "hi" && c.name_hi) || c.name]));
  return (
    <html lang={lang} className={fontVariables}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only z-50 rounded-md bg-green px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
          {t.skip}
        </a>
        <Header lang={lang} />
        <main id="main" className="flex-1">{children}</main>
        <Footer lang={lang} />
        <Stage lang={lang} labels={DRAWERS.map((d) => names.get(d) ?? "")} />
      </body>
    </html>
  );
}
