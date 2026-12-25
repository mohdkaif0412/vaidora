import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/store/checkout-form";
import { getUser } from "@/lib/auth";
import { getCart } from "@/lib/cart";
import { storeDate } from "@/lib/dates";
import { env } from "@/lib/env";
import { formatDate, money } from "@/lib/format";
import { localePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { pageLocale } from "@/lib/page";
import { paymentsEnabled } from "@/lib/payments";
import { getSettings } from "@/lib/store-data";
import { userClient } from "@/lib/supabase/server";

export async function generateMetadata({ params }: PageProps<"/[lang]/checkout">): Promise<Metadata> {
  return { title: (await pageLocale(params)).t.checkout.title, robots: { index: false } };
}
export default async function CheckoutPage({ params }: PageProps<"/[lang]/checkout">) {
  const { lang, t } = await pageLocale(params);
  return (
    <div className="shell pt-8 sm:pt-12">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h1 className="text-4xl">{t.checkout.title}</h1>
        <Link href={localePath(lang, "/cart")} className="inline-flex min-h-11 items-center gap-2 font-semibold underline decoration-coral decoration-2 underline-offset-4"><ArrowLeft className="size-5" aria-hidden="true" />{t.checkout.back}</Link>
      </div>
      <Suspense fallback={<div className="min-h-[70vh]" />}><Body lang={lang} /></Suspense>
    </div>
  );
}
async function Body({ lang }: { lang: Locale }) {
  const user = await getUser();
  if (!user) redirect(`${localePath(lang, "/login")}?next=${localePath(lang, "/checkout")}`);
  const t = getDictionary(lang);
  const db = await userClient();
  const [lines, addresses, rx, settings] = await Promise.all([
    getCart(),
    db.from("addresses").select("id, recipient, phone, line1, line2, city, state, pincode, is_default").eq("user_id", user.id).order("is_default", { ascending: false }),
    db.from("prescriptions").select("id, status, created_at, valid_until").eq("user_id", user.id).is("order_id", null).neq("status", "rejected").order("created_at", { ascending: false }).limit(5),
    getSettings(),
  ]);
  if (addresses.error) throw addresses.error;
  if (rx.error) throw rx.error;
  if (!lines.length) redirect(localePath(lang, "/cart"));
  const saved = lines.reduce((s, l) => s + (l.mrp - l.price) * l.qty, 0);
  return (
    <CheckoutForm lang={lang} t={t.checkout} upload={t.upload} errors={t.errors} addresses={addresses.data} online={paymentsEnabled()}
      lines={lines.map(({ id, name, qty, price, schedule, form, pack_type_3d, label_colour }) => ({ id, name, qty, price, rx: schedule !== "OTC", form, kind: pack_type_3d, colour: label_colour }))}
      saving={saved > 0 ? t.cart.save(money(saved)) : null}
      prescriptions={rx.data.filter((r) => !r.valid_until || r.valid_until >= storeDate()).map((r) => ({ id: r.id, label: `${formatDate(r.created_at, lang, true)}, ${t.account.rxStatus[r.status]}` }))}
      store={`${settings.store_name}, ${settings.address}`} supabase={{ url: env.NEXT_PUBLIC_SUPABASE_URL, anonKey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY }} />
  );
}
