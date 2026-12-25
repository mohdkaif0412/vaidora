import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pages, POLICY_SLUGS } from "@/lib/i18n/pages";
import { alternates, pageLocale } from "@/lib/page";

export const generateStaticParams = () => POLICY_SLUGS.map((slug) => ({ slug }));
async function load(params: PageProps<"/[lang]/policies/[slug]">["params"]) {
  const { slug } = await params;
  const { lang } = await pageLocale(params);
  if (!POLICY_SLUGS.includes(slug)) notFound();
  return { lang, slug, policy: pages[lang].policies[slug] };
}
export async function generateMetadata({ params }: PageProps<"/[lang]/policies/[slug]">): Promise<Metadata> {
  const { lang, slug, policy } = await load(params);
  return { title: policy.title, alternates: alternates(lang, `/policies/${slug}`) };
}
export default async function PolicyPage({ params }: PageProps<"/[lang]/policies/[slug]">) {
  const { lang, policy } = await load(params);
  return (
    <div className="shell max-w-3xl pt-12 sm:pt-20">
      <h1 className="text-4xl">{policy.title}</h1>
      <p className="mt-5 border-l-3 border-coral pl-4 text-amber-ink">{pages[lang].policyNote}</p>
      {policy.sections.map(([h, b]) => <section key={h} className="mt-10"><h2 className="text-xl">{h}</h2><p className="mt-2 max-w-prose">{b}</p></section>)}
    </div>
  );
}
