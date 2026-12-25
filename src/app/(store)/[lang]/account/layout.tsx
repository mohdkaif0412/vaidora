import { Suspense } from "react";
import { AccountTabs } from "@/components/store/account-tabs";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth-actions";
import { localePath } from "@/lib/i18n/config";
import { pageLocale } from "@/lib/page";

export default async function AccountLayout({ children, params }: LayoutProps<"/[lang]/account">) {
  const { lang, t } = await pageLocale(params);
  const tabs = (Object.entries(t.account.tabs) as [string, string][]).map(([k, label]) => ({ label, href: localePath(lang, k === "orders" ? "/account" : `/account/${k}`) }));
  return (
    <div className="shell pt-6 sm:pt-8 print:p-0">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 print:hidden">
        <Suspense fallback={<div className="min-h-12" />}><AccountTabs tabs={tabs} label={t.account.title} /></Suspense>
        <form action={signOut}><input type="hidden" name="lang" value={lang} /><Button type="submit" variant="quiet" className="max-sm:-ml-3">{t.account.signOut}</Button></form>
      </div>
      <Suspense fallback={<div className="min-h-80" />}>{children}</Suspense>
    </div>
  );
}
