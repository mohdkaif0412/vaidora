import type { Metadata } from "next";
import { first, PageHead, SearchForm, Tabs } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { OrdersTable } from "./table";

export const metadata: Metadata = { title: "Orders" };
const VIEWS = [["", "All"], ["placed", "Placed"], ["rx_review", "Rx review"], ["confirmed", "Confirmed"], ["packed", "Packed"], ["out_for_delivery", "Out / ready"], ["delivered", "Delivered"], ["cancelled", "Cancelled"], ["refund_due", "Refund due"]];

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  const staff = await requireStaff();
  const p = await searchParams;
  const status = VIEWS.find(([v]) => v === first(p.status))?.[0] ?? "";
  return (
    <>
      <PageHead title="Orders" note={staff.role === "delivery" ? "Orders assigned to you." : undefined} />
      <SearchForm label="Order number" value={first(p.q)} hidden={status ? { status } : undefined} />
      <Tabs label="Order status" current={status} items={VIEWS.map(([key, label]) => ({ key, label, href: key ? `/admin/orders?status=${key}` : "/admin/orders" }))} />
      <OrdersTable status={status} q={first(p.q)} />
    </>
  );
}
