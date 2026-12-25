import type { Metadata } from "next";
import Link from "next/link";
import { accountPage } from "@/lib/account";
import { formatDate, money } from "@/lib/format";
import { localePath } from "@/lib/i18n/config";
import { shownStatus } from "@/lib/order-status";
import { pageLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/account">): Promise<Metadata> {
  return { title: (await pageLocale(params)).t.account.tabs.orders, robots: { index: false } };
}
export default async function OrdersPage({ params }: PageProps<"/[lang]/account">) {
  const { lang, t, user, db } = await accountPage(params);
  const { data, error } = await db.from("orders").select("id, order_no, status, fulfilment, total, created_at, order_items(name, qty)").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50);
  if (error) throw error;
  return (
    <>
      <h1 className="text-3xl">{t.account.tabs.orders}</h1>
      {!data.length && <p className="mt-4 text-ink-soft">{t.account.noOrders} <Link className="text-ink underline underline-offset-4" href={localePath(lang, "/shop")}>{t.cart.browse}</Link></p>}
      <ul className="mt-6 divide-y divide-mist rounded-lg bg-white px-5 shadow-card empty:hidden sm:px-7">
        {data.map((o) => (
          <li key={o.id} className="grid gap-2 py-5 sm:grid-cols-[1fr_auto] sm:items-center">
            <div>
              <p><Link className="price text-lg font-semibold underline-offset-4 hover:underline" href={localePath(lang, `/account/orders/${o.order_no}`)}>{o.order_no}</Link> <span className="ml-2 rounded-full bg-amber-tint px-3 py-1 text-sm font-semibold">{t.order.status[shownStatus(o)]}</span></p>
              <p className="mt-1 text-ink-soft">{formatDate(o.created_at, lang)}. {o.order_items.map((i) => `${i.name} × ${i.qty}`).join(", ")}</p>
            </div>
            <p className="price text-lg font-semibold">{money(o.total)}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
