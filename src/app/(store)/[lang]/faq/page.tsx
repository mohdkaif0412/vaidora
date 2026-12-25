import type { Metadata } from "next";
import { pages } from "@/lib/i18n/pages";
import { alternates, pageLocale } from "@/lib/page";
import { getFaqs } from "@/lib/store-data";

export async function generateMetadata({ params }: PageProps<"/[lang]/faq">): Promise<Metadata> {
  const { lang } = await pageLocale(params);
  return { title: pages[lang].faq.title, alternates: alternates(lang, "/faq") };
}
export default async function FaqPage({ params }: PageProps<"/[lang]/faq">) {
  const { lang } = await pageLocale(params);
  const hi = lang === "hi";
  return (
    <div className="shell pt-12 sm:pt-20">
      <h1 className="text-4xl">{pages[lang].faq.title}</h1>
      <div className="mt-10 max-w-3xl divide-y divide-mist border-y border-mist">
        {(await getFaqs()).map((f) => (
          <details key={f.id} className="group">
            <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 text-lg font-semibold">{(hi && f.question_hi) || f.question}<span aria-hidden="true" className="text-2xl leading-none text-coral transition-transform group-open:rotate-45">+</span></summary>
            <p className="max-w-prose pb-6">{(hi && f.answer_hi) || f.answer}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
