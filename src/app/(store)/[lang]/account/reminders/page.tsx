import type { Metadata } from "next";
import Link from "next/link";
import { accountPage } from "@/lib/account";
import { formatDate } from "@/lib/format";
import { localePath } from "@/lib/i18n/config";
import { pageLocale } from "@/lib/page";
import { removeReminder } from "@/lib/shop-actions";

export async function generateMetadata({ params }: PageProps<"/[lang]/account/reminders">): Promise<Metadata> {
  return { title: (await pageLocale(params)).t.account.tabs.reminders, robots: { index: false } };
}
export default async function RemindersPage({ params }: PageProps<"/[lang]/account/reminders">) {
  const { lang, t, user, db } = await accountPage(params);
  const w = t.account;
  const { data, error } = await db.from("refill_reminders").select("id, interval_days, next_due, products(name, slug)").eq("user_id", user.id).order("next_due");
  if (error) throw error;
  return (
    <>
      <h1 className="text-3xl">{w.tabs.reminders}</h1>
      {!data.length && <p className="mt-4 text-ink-soft">{w.noReminders}</p>}
      <ul className="mt-6 divide-y divide-mist rounded-lg bg-white px-5 shadow-card empty:hidden sm:px-7">
        {data.map((r) => r.products && (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
            <p><Link className="font-semibold underline-offset-4 hover:underline" href={localePath(lang, `/product/${r.products.slug}`)}>{r.products.name}</Link><br /><span className="text-ink-soft">{t.product.every} {r.interval_days} {t.product.days}. {w.nextDue}: {formatDate(r.next_due, lang)}</span></p>
            <form action={removeReminder}><input type="hidden" name="id" value={r.id} /><button className="min-h-11 font-semibold underline underline-offset-4" aria-label={`${w.remove}: ${r.products.name}`}>{w.remove}</button></form>
          </li>
        ))}
      </ul>
    </>
  );
}
