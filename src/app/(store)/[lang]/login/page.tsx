import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/store/login-form";
import { env } from "@/lib/env";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ params }: PageProps<"/[lang]/login">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <div className="shell flex justify-center pt-14 sm:pt-24">
      <Suspense fallback={<div className="min-h-96" />}>
        <LoginForm lang={lang} t={getDictionary(lang).login} phoneEnabled={env.NEXT_PUBLIC_PHONE_OTP_ENABLED} />
      </Suspense>
    </div>
  );
}
