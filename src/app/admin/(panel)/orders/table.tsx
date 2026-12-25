import Link from "next/link";
import { Table, Tag, Td } from "@/components/admin/ui";
import { formatDate, money } from "@/lib/format";
import { shopEn } from "@/lib/i18n/shop-en";
import { shownStatus, type OrderStatus } from "@/lib/order-status";
import { userClient } from "@/lib/supabase/server";

export async function OrdersTable({ status, q }: { status?: string; q?: string }) {
  let query = (await userClient()).from("orders").select("id, order_no, status, fulfilment, total, payment_method, payment_status, created_at, address, order_items(id)").order("created_at", { ascending: false }).limit(200);
  if (status === "refund_due") query = query.eq("payment_status", "refund_due");
  else if (status) query = query.eq("status", status as OrderStatus);
  if (q) query = query.ilike("order_no", `%${q.replace(/[^\w]/g, "")}%`);
  const { data, error } = await query;
  if (error) throw error;
  return (
    <Table label="Orders" head={["Order", "Placed", "Status", "Customer", "Items", "Total", "Payment"]} empty="No orders here.">
      {data.map((o) => (
        <tr key={o.id}>
          <Td><Link href={`/admin/orders/${o.id}`} className="font-semibold underline underline-offset-4">{o.order_no}</Link></Td>
          <Td className="whitespace-nowrap">{formatDate(o.created_at, "en", true)}</Td>
          <Td><Tag tone={o.status === "rx_review" ? "warn" : o.status === "cancelled" ? "bad" : "plain"}>{shopEn.order.status[shownStatus(o)]}</Tag></Td>
          <Td>{(o.address as { recipient?: string } | null)?.recipient ?? "Store pickup"}</Td><Td>{o.order_items.length}</Td><Td className="font-semibold">{money(o.total)}</Td>
          <Td className="whitespace-nowrap">{o.payment_method === "cod" ? "COD" : "Online"}, {o.payment_status.replace("_", " ")}</Td>
        </tr>
      ))}
    </Table>
  );
}
