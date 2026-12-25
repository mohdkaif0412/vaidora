import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { accountPage } from "@/lib/account";
import { formatDate } from "@/lib/format";
import { localePath } from "@/lib/i18n/config";
import { pageLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/account/prescriptions">): Promise<Metadata> {
  return { title: (await pageLocale(params)).t.account.tabs.prescriptions, robots: { index: false } };
}
export default async function PrescriptionsPage({ params }: PageProps<"/[lang]/account/prescriptions">) {
  const { lang, t, user, db } = await accountPage(params);
  const w = t.account;
  const { data, error } = await db.from("prescriptions").select("id, status, created_at, valid_until, reject_reason, orders(order_no)").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50);
  if (error) throw error;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl">{w.tabs.prescriptions}</h1><Link className={buttonClass()} href={localePath(lang, "/upload-prescription")}>{t.nav.upload}</Link></div>
      {!data.length && <p className="mt-4 text-ink-soft">{w.noRx}</p>}
      <ul className="mt-6 divide-y divide-mist rounded-lg bg-white px-5 shadow-card empty:hidden sm:px-7">
        {data.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
            <div>
              <p className="font-semibold">{w.rxStatus[r.status]}{r.orders && <span className="font-normal text-ink-soft">, {t.order.title} {r.orders.order_no}</span>}</p>
              <p className="text-ink-soft">{w.uploaded} {formatDate(r.created_at, lang, true)}{r.valid_until && `. ${w.validUntil} ${formatDate(r.valid_until, lang)}`}</p>
              {r.reject_reason && <p className="mt-1">{w.reason}: {r.reject_reason}</p>}
            </div>
            <a className={buttonClass("secondary")} href={`/api/prescriptions/${r.id}`} target="_blank" rel="noreferrer">{w.open}</a>
          </li>
        ))}
      </ul>
    </>
  );
}
