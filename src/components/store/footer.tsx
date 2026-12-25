import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { localePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { pages, POLICY_SLUGS } from "@/lib/i18n/pages";
import { getHours, getSettings } from "@/lib/store-data";

const linkClass = "underline decoration-amber decoration-2 underline-offset-4 hover:decoration-white";

export async function Footer({ lang }: { lang: Locale }) {
  const dict = getDictionary(lang);
  const t = dict.footer;
  const [s, hours] = await Promise.all([getSettings(), getHours()]);
  return (
    <footer className="relative z-10 mt-24 on-green bg-ink text-white print:hidden">
      <div className="shell grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.1fr_0.7fr_0.9fr_1.9fr]">
        <Column title={t.visit}>
          <p>{s.address}</p>
          <a className={linkClass} href={s.map_url} target="_blank" rel="noreferrer">{t.map}</a>
        </Column>
        <Column title={t.hours}>
          {hours.map((h) => (
            <p key={h.days}>{t.days[h.days] ?? h.days}<br /><span className="price">{h.open} – {h.close}</span></p>
          ))}
        </Column>
        <Column title={t.contact}>
          <a className={linkClass} href={`tel:${s.phone}`}>{s.phone}</a>
          <a className={linkClass} href={`mailto:${s.email}`}>{s.email}</a>
        </Column>
        <Column title={t.licence}>
          <dl className="grid gap-x-4 gap-y-1.5 sm:grid-cols-[auto_1fr]">
            {[[t.drugLicence, s.drug_licence_no], [t.gstin, s.gstin], [t.pharmacist, s.pharmacist_name], [t.regNo, s.pharmacist_reg_no]].map(([k, v]) => (
              <div key={k} className="contents"><dt className="text-white/75">{k}</dt><dd className="mb-2 sm:mb-0">{v}</dd></div>
            ))}
          </dl>
          {s.is_placeholder && <p className="border-l-3 border-amber pl-3 text-sm text-amber">{t.placeholder}</p>}
        </Column>
      </div>
      <nav aria-label={dict.nav.policies} className="border-t border-white/15">
        <ul className="shell flex flex-wrap gap-x-6 py-4 pr-20">
          {[["/shop", dict.nav.shop], ["/upload-prescription", dict.nav.upload], ["/about", dict.nav.about], ["/contact", dict.nav.contact], ["/faq", dict.nav.faq], ...POLICY_SLUGS.map((p) => [`/policies/${p}`, pages[lang].policies[p].title])].map(([href, label]) => (
            <li key={href}><Link href={localePath(lang, href)} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{label}</Link></li>
          ))}
        </ul>
      </nav>
      <a href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noreferrer" data-help aria-label={dict.nav.help}
        className="fixed right-4 bottom-4 z-30 grid size-13 place-items-center rounded-full bg-green text-white ring-3 ring-white shadow-[0_10px_24px_-10px_rgb(18_54_46/0.6)] hover:bg-green-hover sm:right-6 sm:bottom-6">
        <MessageCircle className="size-6" aria-hidden="true" />
      </a>
    </footer>
  );
}

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid content-start justify-items-start gap-3">
      <h2 className="text-lg">{title}</h2>
      {children}
    </section>
  );
}
