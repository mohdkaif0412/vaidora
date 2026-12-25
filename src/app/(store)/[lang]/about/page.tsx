import type { Metadata } from "next";
import { pages } from "@/lib/i18n/pages";
import { alternates, pageLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const { lang, t } = await pageLocale(params);
  return { title: t.nav.about, description: pages[lang].about.lead, alternates: alternates(lang, "/about") };
}
export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const { about } = pages[(await pageLocale(params)).lang];
  return (
    <div className="shell pt-12 sm:pt-20">
      <h1 className="max-w-[16ch] text-4xl">{about.title}</h1><p className="mt-5 max-w-[58ch] text-lg text-ink-soft">{about.lead}</p>
      <div className="mt-14 divide-y divide-mist border-y border-mist">{about.sections.map(([h, b]) => <section key={h} className="grid gap-3 py-8 md:grid-cols-[1fr_1.4fr] md:gap-12"><h2 className="text-xl">{h}</h2><p className="max-w-prose">{b}</p></section>)}</div>
    </div>
  );
}
