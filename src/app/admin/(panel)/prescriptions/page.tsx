import type { Metadata } from "next";
import Link from "next/link";
import { first, PageHead, Table, Tabs, Tag, Td } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { userClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Prescriptions" };
const VIEWS = ["pending", "approved", "rejected"] as const;

export default async function PrescriptionQueue({ searchParams }: PageProps<"/admin/prescriptions">) {
  await requireStaff("owner", "pharmacist");
  const wanted = first((await searchParams).status);
  const view = VIEWS.find((v) => v === wanted) ?? "pending";
  const db = await userClient();
  const [list, waiting] = await Promise.all([
    db.from("prescriptions").select("id, status, created_at, doctor_name, patient_name, orders(order_no)").eq("status", view).order("created_at", { ascending: view === "pending" }).limit(200),
    // Orders holding an already approved prescription still need each new item cleared.
    db.from("orders").select("id, order_no, prescriptions!inner(id, status)").eq("status", "rx_review").is("rx_cleared_at", null).eq("prescriptions.status", "approved"),
  ]);
  if (list.error) throw list.error;
  return (
    <>
      <PageHead title="Prescriptions" note="Oldest first. H and H1 orders stay on hold until a registered pharmacist approves them here." />
      <Tabs label="Status" current={view} items={VIEWS.map((v) => ({ key: v, label: v === "pending" ? "To check" : v === "approved" ? "Approved" : "Rejected", href: `/admin/prescriptions?status=${v}` }))} />
      {view === "pending" && waiting.data?.map((o) => <p key={o.id} className="mb-3 border-l-3 border-coral pl-4">Order {o.order_no} uses an approved prescription and has items to clear. <Link className="font-semibold underline underline-offset-4" href={`/admin/prescriptions/${o.prescriptions[0].id}`}>Review items</Link></p>)}
      <Table label="Prescriptions" head={["Received", "Order", "Patient", "Doctor", "Status"]} empty={view === "pending" ? "Nothing to check. New uploads appear here." : "None yet."}>
        {list.data.map((r) => <tr key={r.id}><Td><Link className="font-semibold underline underline-offset-4" href={`/admin/prescriptions/${r.id}`}>{formatDate(r.created_at, "en", true)}</Link></Td><Td>{r.orders?.order_no ?? "Not linked"}</Td><Td>{r.patient_name ?? "To be recorded"}</Td><Td>{r.doctor_name ?? "To be recorded"}</Td><Td><Tag tone={r.status === "pending" ? "warn" : r.status === "rejected" ? "bad" : "plain"}>{r.status}</Tag></Td></tr>)}
      </Table>
    </>
  );
}
