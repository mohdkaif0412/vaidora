import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { RxReviewForm } from "@/components/admin/rx-review-form";
import { RxViewer } from "@/components/admin/rx-viewer";
import { PageHead, Panel, Tag } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { storeDate } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import { userClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Review prescription" };

export default async function ReviewPage({ params }: PageProps<"/admin/prescriptions/[id]">) {
  const staff = await requireStaff("owner", "pharmacist");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const db = await userClient();
  const { data: rx, error } = await db.from("prescriptions")
    .select("*, orders(id, order_no, status, order_items(id, name, qty, schedule, pack_size, prescription_approvals(approved_qty, pharmacist_reg_no)))").eq("id", id.data).maybeSingle();
  if (error) throw error;
  if (!rx) notFound();
  const items = (rx.orders?.order_items ?? []).filter((i) => i.schedule !== "OTC");
  const open = items.filter((i) => !i.prescription_approvals);
  const canReview = Boolean(staff.pharmacist_reg_no) && (rx.status === "pending" || (rx.status === "approved" && open.length > 0 && rx.orders?.status === "rx_review"));
  return (
    <>
      <PageHead title="Review prescription" note={<>Received {formatDate(rx.created_at, "en", true)}{rx.orders && `, for order ${rx.orders.order_no}`} <Tag tone={rx.status === "pending" ? "warn" : rx.status === "rejected" ? "bad" : "plain"}>{rx.status}</Tag></>} />
      <div className="grid items-start gap-6 xl:grid-cols-[1.4fr_1fr]">
        <RxViewer src={`/api/prescriptions/${rx.id}`} pdf={rx.mime === "application/pdf"} />
        <div className="grid gap-6">
          <Panel title="Medicines to match">
            {items.length ? <ul className="divide-y divide-mist">{items.map((i) => <li key={i.id} className="py-3"><p className="font-semibold">{i.name} × {i.qty}</p><p className="text-sm text-ink-soft">Schedule {i.schedule}, {i.pack_size}{i.prescription_approvals && `. Cleared by reg. no. ${i.prescription_approvals.pharmacist_reg_no}`}</p></li>)}</ul> : <p className="text-ink-soft">Not linked to an order yet. You can still check that it is valid.</p>}
          </Panel>
          {rx.status !== "pending" && <Panel title="Decision"><dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">{[["Doctor", rx.doctor_name], ["Patient", rx.patient_name], ["Written on", rx.prescribed_on], ["Valid until", rx.valid_until], ["Reason", rx.reject_reason], ["Reviewed", rx.reviewed_at && formatDate(rx.reviewed_at, "en", true)]].filter(([, v]) => v).map(([k, v]) => <div key={k} className="contents"><dt className="text-ink-soft">{k}</dt><dd>{v}</dd></div>)}</dl></Panel>}
          {canReview ? <RxReviewForm rx={rx.id} reviewed={rx.status === "approved" ? { doctor: rx.doctor_name!, patient: rx.patient_name!, on: rx.prescribed_on!, until: rx.valid_until! } : null} today={storeDate()} items={open.map((i) => ({ value: `${i.id}:${i.qty}`, label: `${i.name} × ${i.qty}` }))} />
            : rx.status === "pending" && <Panel><p>Only a registered pharmacist can approve or reject. Your staff record has no registration number.</p></Panel>}
        </div>
      </div>
    </>
  );
}
