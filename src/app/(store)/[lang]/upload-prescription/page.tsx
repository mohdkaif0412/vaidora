import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { UploadFlow } from "@/components/store/upload-flow";
import { buttonClass } from "@/components/ui/button";
import { getUser } from "@/lib/auth";
import { env } from "@/lib/env";
import { localePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { alternates, pageLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/upload-prescription">): Promise<Metadata> {
  const { lang, t } = await pageLocale(params);
  return { title: t.nav.upload, description: t.upload.lead, alternates: alternates(lang, "/upload-prescription") };
}
export default async function UploadPage({ params }: PageProps<"/[lang]/upload-prescription">) {
  const { lang, t } = await pageLocale(params);
  return (
    <div className="shell grid gap-10 pt-10 sm:pt-14 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
      <div>
        <h1 className="text-3xl sm:text-4xl">{t.upload.title}</h1>
        <p className="mt-4 max-w-prose text-lg text-ink-soft">{t.upload.lead}</p>
        <h2 className="mt-8 font-sans text-base font-semibold tracking-normal">{t.upload.tips}</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 marker:text-coral">{t.upload.tipList.map((x) => <li key={x}>{x}</li>)}</ul>
      </div>
      <Suspense fallback={<div className="min-h-60 rounded-lg bg-mist/60" />}><Gate lang={lang} /></Suspense>
    </div>
  );
}
async function Gate({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);
  if (!(await getUser())) return (
    <div className="grid content-start justify-items-start gap-4 self-start rounded-lg border border-mist bg-white p-6 sm:p-8">
      <p className="text-lg">{t.errors.SIGN_IN}</p>
      <Link className={buttonClass()} href={`${localePath(lang, "/login")}?next=${localePath(lang, "/upload-prescription")}`}>{t.signIn}</Link>
    </div>
  );
  return <UploadFlow t={t.upload} url={env.NEXT_PUBLIC_SUPABASE_URL} anonKey={env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY} shopHref={localePath(lang, "/shop")} />;
}
