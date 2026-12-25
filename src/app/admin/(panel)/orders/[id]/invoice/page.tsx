import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Invoice, loadInvoice } from "@/components/invoice";
import { requireStaff } from "@/lib/auth";
import { userClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Tax invoice" };
export default async function AdminInvoicePage({ params }: PageProps<"/admin/orders/[id]/invoice">) {
  await requireStaff();
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const db = await userClient();
  const { data: o } = await db.from("orders").select("order_no").eq("id", id.data).maybeSingle();
  const data = o && (await loadInvoice(db, o.order_no));
  if (!data) notFound();
  return <Invoice data={data} />;
}
