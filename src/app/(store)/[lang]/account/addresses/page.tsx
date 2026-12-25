import type { Metadata } from "next";
import { AddressForm } from "@/components/store/address-form";
import { accountPage } from "@/lib/account";
import { pageLocale } from "@/lib/page";
import { makeDefaultAddress, removeAddress } from "@/lib/shop-actions";

export async function generateMetadata({ params }: PageProps<"/[lang]/account/addresses">): Promise<Metadata> {
  return { title: (await pageLocale(params)).t.account.tabs.addresses, robots: { index: false } };
}
export default async function AddressesPage({ params }: PageProps<"/[lang]/account/addresses">) {
  const { t, user, db } = await accountPage(params);
  const w = t.account;
  const { data, error } = await db.from("addresses").select("*").eq("user_id", user.id).order("is_default", { ascending: false }).order("created_at");
  if (error) throw error;
  const link = "min-h-11 font-semibold underline decoration-mist decoration-2 underline-offset-4 hover:decoration-ink";
  return (
    <>
      <h1 className="text-3xl">{w.tabs.addresses}</h1>
      {!data.length && <p className="mt-4 text-ink-soft">{w.noAddresses}</p>}
      <ul className="mt-6 divide-y divide-mist rounded-lg bg-white px-5 shadow-card empty:hidden sm:px-7">
        {data.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-5">
            <p><strong>{a.recipient}</strong>, <span className="price">{a.phone}</span>{a.is_default && <span className="ml-2 rounded-sm bg-mist px-2 py-1 text-sm font-medium">{w.isDefault}</span>}<br />{[a.line1, a.line2, a.city, a.state].filter(Boolean).join(", ")} <span className="price">{a.pincode}</span></p>
            <div className="flex gap-6">
              {!a.is_default && <form action={makeDefaultAddress}><input type="hidden" name="id" value={a.id} /><button className={link}>{w.makeDefault}</button></form>}
              <form action={removeAddress}><input type="hidden" name="id" value={a.id} /><button className={link} aria-label={`${w.remove}: ${a.recipient}, ${a.line1}`}>{w.remove}</button></form>
            </div>
          </li>
        ))}
      </ul>
      <h2 className="mt-12 mb-4 text-xl">{t.checkout.newAddress}</h2>
      <div className="max-w-2xl"><AddressForm t={t.checkout} errors={t.errors} /></div>
    </>
  );
}
