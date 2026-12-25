import type { Metadata } from "next";
import { buttonClass } from "@/components/ui/button";
import { pages } from "@/lib/i18n/pages";
import { alternates, pageLocale } from "@/lib/page";
import { getHours, getSettings } from "@/lib/store-data";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang, t } = await pageLocale(params);
  return { title: t.nav.contact, alternates: alternates(lang, "/contact") };
}
export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang, t } = await pageLocale(params);
  const w = pages[lang].contact;
  const [s, hours] = await Promise.all([getSettings(), getHours()]);
  const link = "font-semibold underline decoration-mist decoration-2 underline-offset-4 hover:decoration-ink";
  return (
    <div className="shell pt-12 sm:pt-20">
      <h1 className="text-4xl">{w.title}</h1><p className="mt-5 max-w-prose text-lg text-ink-soft">{w.lead}</p>
      <a className={buttonClass("primary", "mt-8")} href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noreferrer">{w.whatsapp}</a>
      <dl className="mt-14 grid gap-10 border-t border-mist pt-10 sm:grid-cols-3">
        <div><dt className="text-ink-soft">{t.footer.visit}</dt><dd className="mt-1 text-lg">{s.address}<br /><a className={link} href={s.map_url} target="_blank" rel="noreferrer">{w.map}</a></dd></div>
        <div><dt className="text-ink-soft">{t.footer.hours}</dt><dd className="mt-1 text-lg">{hours.map((h) => <p key={h.days}>{t.footer.days[h.days] ?? h.days}: <span className="price">{h.open} – {h.close}</span></p>)}</dd></div>
        <div><dt className="text-ink-soft">{t.footer.contact}</dt><dd className="mt-1 text-lg"><a className={link} href={`tel:${s.phone}`}>{s.phone}</a><br /><a className={link} href={`mailto:${s.email}`}>{s.email}</a></dd></div>
      </dl>
    </div>
  );
}
