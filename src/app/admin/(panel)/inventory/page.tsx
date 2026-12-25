import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, AField, ASelect } from "@/components/admin/action-form";
import { first, PageHead, SearchForm, Table, Tabs, Tag, Td } from "@/components/admin/ui";
import { adjustBatch, receiveBatch } from "@/lib/admin/actions";
import { requireStaff } from "@/lib/auth";
import { storeDate } from "@/lib/dates";
import { money } from "@/lib/format";
import { userClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Inventory" };
const VIEWS = [["all", "All batches"], ["30", "Expire in 30 days"], ["60", "60 days"], ["90", "90 days"], ["expired", "Expired"], ["low", "Low stock"]];

export default async function InventoryPage({ searchParams }: PageProps<"/admin/inventory">) {
  const staff = await requireStaff("owner", "pharmacist", "staff");
  const p = await searchParams;
  const view = VIEWS.find(([v]) => v === first(p.view))?.[0] ?? "all";
  const q = first(p.q);
  const db = await userClient();
  const products = await db.from("products").select("id, name").is("archived_at", null).order("name");
  const costs = staff.role !== "staff";
  return (
    <>
      <PageHead title="Inventory" note="The earliest expiry is sold first. Expired batches are blocked from sale automatically.">
        {costs && <a download className="inline-flex min-h-12 items-center rounded-md border border-line-strong bg-white px-6 font-semibold hover:border-green" href="/admin/export?report=stock">Export CSV</a>}
      </PageHead>
      <details className="mb-6 rounded-lg border border-mist bg-white">
        <summary className="min-h-12 cursor-pointer px-5 py-3 font-semibold">Receive stock</summary>
        <div className="border-t border-mist p-5"><ActionForm action={receiveBatch} submit="Add to stock">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"><ASelect name="product" label="Product" placeholder="Choose a product" options={(products.data ?? []).map((x) => [x.id, x.name])} /><AField id="batch_no" name="batch_no" label="Batch number" /><AField id="expiry" name="expiry" type="date" min={storeDate(1)} label="Expiry" /><AField id="qty" name="qty" type="number" min={1} label="Quantity" /><AField id="mrp" name="mrp" inputMode="decimal" label="MRP on pack (₹)" /><AField id="purchase" name="purchase" inputMode="decimal" label="Purchase price (₹)" /></div>
        </ActionForm></div>
      </details>
      <SearchForm label="Product or batch number" value={q} hidden={{ view }} />
      <Tabs label="View" current={view} items={VIEWS.map(([key, label]) => ({ key, label, href: `/admin/inventory?view=${key}` }))} />
      {view === "low" ? <Low /> : <Batches view={view} q={q} costs={costs} />}
    </>
  );
}
async function Low() {
  const { data, error } = await (await userClient()).rpc("admin_low_stock");
  if (error) throw error;
  return <Table label="Low stock" head={["Product", "Can be sold", "Alert at"]} empty="Everything is well stocked.">{data.map((r) => <tr key={r.product_id}><Td><Link className="font-semibold underline underline-offset-4" href={`/admin/products/${r.product_id}`}>{r.name}</Link></Td><Td>{r.sellable}</Td><Td>{r.low_stock_at}</Td></tr>)}</Table>;
}
async function Batches({ view, q, costs }: { view: string; q?: string; costs: boolean }) {
  const { data, error } = await (await userClient()).rpc("admin_stock", { p_filter: view, p_q: q });
  if (error) throw error;
  return (
    <Table label="Batches" head={["Product", "Batch", "Expiry", "On hand", "Held", "MRP", ...(costs ? ["Purchase"] : []), "Adjust"]} empty="No batches here.">
      {data.map((b) => (
        <tr key={b.batch_id}>
          <Td className="min-w-52 font-semibold">{b.product}</Td><Td>{b.batch_no}</Td>
          <Td className="whitespace-nowrap">{b.expiry}<br />{b.days_left <= 0 ? <Tag tone="bad">Expired</Tag> : b.days_left <= 90 && <Tag tone="warn">{b.days_left} days left</Tag>}</Td>
          <Td>{b.qty_on_hand}</Td><Td>{b.qty_reserved}</Td><Td>{money(b.mrp)}</Td>{costs && <Td>{b.purchase_price === null ? "" : money(b.purchase_price)}</Td>}
          <Td><details className="min-w-24"><summary className="cursor-pointer underline underline-offset-4">Change</summary><div className="w-56 pt-3"><ActionForm action={adjustBatch} submit="Save" variant="secondary" className="grid gap-3" hidden={{ batch: b.batch_id }}><AField id={`c-${b.batch_id}`} name="change" type="number" label="Add or remove" hint="Use a minus to remove" /><AField id={`r-${b.batch_id}`} name="reason" label="Reason" /></ActionForm></div></details></Td>
        </tr>
      ))}
    </Table>
  );
}
