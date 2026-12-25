import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Invoice, loadInvoice } from "@/components/invoice";
import { accountPage } from "@/lib/account";

export const metadata: Metadata = { title: "Tax invoice", robots: { index: false } };
export default async function InvoicePage({ params }: PageProps<"/[lang]/account/orders/[no]/invoice">) {
  const { db } = await accountPage(params);
  const data = await loadInvoice(db, (await params).no);
  if (!data) notFound();
  return <Invoice data={data} />;
}
