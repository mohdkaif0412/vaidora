import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ActionForm, AField, ASelect, AText } from "@/components/admin/action-form";
import { PageHead, Panel, Tag } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { addNote, assignRider, moveOrder, refund } from "@/lib/admin/actions";
import { requireStaff } from "@/lib/auth";
import { formatDate, money } from "@/lib/format";
import { shopEn } from "@/lib/i18n/shop-en";
import { NEXT_STATUS, shownStatus } from "@/lib/order-status";
import { userClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Order" };
const address = z.object({ recipient: z.string(), phone: z.string(), line1: z.string(), line2: z.string().nullable(), city: z.string(), state: z.string(), pincode: z.string() });

export default async function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  const staff = await requireStaff();
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const db = await userClient();
  const [order, notes, riders] = await Promise.all([
    db.from("orders").select("*, order_items(*, stock_reservations(qty, batches(batch_no, expiry))), order_events(status, created_at), invoices(invoice_no)").eq("id", id.data).maybeSingle(),
    db.from("order_notes").select("id, body, created_at").eq("order_id", id.data).order("created_at"),
    staff.role === "owner" ? db.from("staff_members").select("user_id, display_name").eq("role", "delivery").eq("active", true) : db.rpc("delivery_riders"),
  ]);
  if (order.error) throw order.error;
  const o = order.data;
  if (!o) notFound();
  const a = o.address ? address.parse(o.address) : null;
  const label = (s: string) => shopEn.order.status[shownStatus({ status: s as typeof o.status, fulfilment: o.fulfilment })];
  const clinical = staff.role === "owner" || staff.role === "pharmacist";
  const next = NEXT_STATUS[o.status].filter((s) => (staff.role === "delivery" ? s === "out_for_delivery" || s === "delivered" : true));
  const forward = next.filter((s) => s !== "cancelled");
  const refundable = staff.role === "owner" && ["cancelled", "delivered"].includes(o.status) && ["paid", "refund_due"].includes(o.payment_status);
  return (
    <>
      <PageHead title={`Order ${o.order_no}`} note={`Placed ${formatDate(o.created_at, "en", true)}`}>
        {o.invoices && <Link href={`/admin/orders/${o.id}/invoice`} className={buttonClass("secondary")}>Invoice {o.invoices.invoice_no}</Link>}
      </PageHead>
      <div className="grid items-start gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="grid gap-6">
          <Panel title="Items">
            <ul className="price divide-y divide-mist">
              {o.order_items.map((i) => (
                <li key={i.id} className="flex justify-between gap-6 py-3">
                  <div><p className="font-semibold">{i.name} × {i.qty} {i.schedule !== "OTC" && <Tag tone="warn">Schedule {i.schedule}</Tag>}</p>
                    <p className="text-sm text-ink-soft">{i.pack_size}. {i.stock_reservations.map((r) => r.batches && `Batch ${r.batches.batch_no}, exp ${r.batches.expiry} × ${r.qty}`).filter(Boolean).join("; ")}</p></div>
                  <p>{money(i.line_total)}</p>
                </li>
              ))}
            </ul>
            <dl className="price mt-3 grid grid-cols-[1fr_auto] gap-1.5 border-t border-mist pt-4"><dt>Subtotal</dt><dd>{money(o.subtotal)}</dd><dt>Discount</dt><dd>−{money(o.discount)}</dd><dt>Delivery</dt><dd>{money(o.delivery_fee)}</dd><dt className="text-lg font-semibold">Total</dt><dd className="text-lg font-semibold">{money(o.total)}</dd></dl>
          </Panel>
          <Panel title="Internal notes">
            <ul className="mb-4 grid gap-3">{notes.data?.map((n) => <li key={n.id} className="border-l-3 border-mist pl-4">{n.body}<br /><span className="text-sm text-ink-soft">{formatDate(n.created_at, "en", true)}</span></li>)}</ul>
            <ActionForm action={addNote} submit="Add note" variant="secondary" hidden={{ order: o.id }} key={notes.data?.length}><AText name="body" label="New note" rows={2} /></ActionForm>
          </Panel>
        </div>
        <div className="grid gap-6">
          <Panel title="Status">
            <p className="mb-4 flex flex-wrap items-center gap-2"><Tag tone={o.status === "rx_review" ? "warn" : o.status === "cancelled" ? "bad" : "plain"}>{label(o.status)}</Tag><span className="text-ink-soft">{o.payment_method === "cod" ? "Cash" : "Online"}, {o.payment_status.replace("_", " ")}</span></p>
            {o.status === "rx_review" && <p className="mb-4 border-l-3 border-coral pl-4">{o.rx_cleared_at ? "Prescription approved. Waiting for the customer to pay online." : "A pharmacist must approve the prescription. The order confirms itself after that."} {clinical && !o.rx_cleared_at && <Link className="font-semibold underline underline-offset-4" href="/admin/prescriptions">Open the queue</Link>}</p>}
            {o.cancel_reason && <p className="mb-4">Reason: {o.cancel_reason}</p>}
            {forward.map((s) => <ActionForm key={s} action={moveOrder} submit={`Mark as ${label(s).toLowerCase()}`} hidden={{ order: o.id, status: s }} />)}
            {next.includes("cancelled") && <details className="mt-4 border-t border-mist pt-3"><summary className="min-h-11 cursor-pointer py-2">Cancel this order</summary><ActionForm action={moveOrder} submit="Cancel order" variant="secondary" hidden={{ order: o.id, status: "cancelled" }}><AField id="reason" name="reason" label="Reason" /></ActionForm></details>}
            {refundable && <div className="mt-4 border-t border-mist pt-4"><ActionForm action={refund} submit={`Refund ${money(o.total)}`} variant="secondary" confirm={`Refund ${money(o.total)} for ${o.order_no}? This can't be undone.`} hidden={{ order: o.id }}><AField id="refund-reason" name="reason" label="Reason for refund" /></ActionForm></div>}
          </Panel>
          <Panel title={a ? "Deliver to" : "Store pickup"}>
            {a ? <p>{a.recipient}<br /><a className="price underline underline-offset-4" href={`tel:${a.phone}`}>{a.phone}</a><br />{[a.line1, a.line2, a.city, a.state].filter(Boolean).join(", ")} <span className="price">{a.pincode}</span></p> : <p className="text-ink-soft">The customer will collect this order.</p>}
            {a && staff.role !== "delivery" && !["delivered", "cancelled", "refunded"].includes(o.status) && (
              <div className="mt-5 border-t border-mist pt-4"><ActionForm action={assignRider} submit="Save rider" variant="secondary" hidden={{ order: o.id }}><ASelect name="rider" label="Delivery person" placeholder="Not assigned" defaultValue={o.delivery_staff_id ?? ""} options={(riders.data ?? []).map((r) => [r.user_id, r.display_name])} /></ActionForm></div>
            )}
          </Panel>
          <Panel title="History"><ol className="grid gap-2">{o.order_events.toSorted((x, y) => x.created_at.localeCompare(y.created_at)).map((e) => <li key={e.status} className="flex justify-between gap-4"><span>{label(e.status)}</span><span className="text-ink-soft">{formatDate(e.created_at, "en", true)}</span></li>)}</ol></Panel>
        </div>
      </div>
    </>
  );
}
