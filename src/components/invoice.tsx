import { z } from "zod";
import { Wordmark } from "@/components/brand/logo";
import { PrintButton } from "@/components/print-button";
import { formatDate, rupees } from "@/lib/format";
import type { userClient } from "@/lib/supabase/server";

const seller = z.object({ name: z.string(), address: z.string(), state: z.string(), state_code: z.string(), phone: z.string(), gstin: z.string(), drug_licence_no: z.string(), pharmacist_name: z.string(), pharmacist_reg_no: z.string() });
const buyer = z.object({ recipient: z.string(), phone: z.string(), line1: z.string(), line2: z.string().nullable(), city: z.string(), state: z.string(), pincode: z.string() });

/** Runs as the signed-in person, so RLS decides whose invoice this may be. */
export async function loadInvoice(db: Awaited<ReturnType<typeof userClient>>, orderNo: string) {
  const { data, error } = await db.from("orders").select("*, invoices(*), order_items(*, stock_reservations(batches(batch_no, expiry)))").eq("order_no", orderNo).maybeSingle();
  if (error) throw error;
  return data?.invoices ? { order: data, invoice: data.invoices } : null;
}

export function Invoice({ data: { order: o, invoice: v } }: { data: NonNullable<Awaited<ReturnType<typeof loadInvoice>>> }) {
  const s = seller.parse(v.seller);
  const b = o.address ? buyer.parse(o.address) : null;
  const inter = v.igst > 0;
  const cell = "border border-mist px-2 py-1.5 align-top";
  return (
    <article className="mx-auto max-w-4xl bg-white p-5 text-sm sm:p-10 print:p-0">
      <div className="mb-6 flex justify-end print:hidden"><PrintButton /></div>
      <header className="flex flex-wrap justify-between gap-6 border-b border-mist pb-5">
        <div className="grid gap-1"><Wordmark /><p className="mt-2 font-semibold">{s.name}</p><p>{s.address}</p><p>{s.state} ({s.state_code}). {s.phone}</p><p>GSTIN: {s.gstin}</p><p>Drug licence: {s.drug_licence_no}</p></div>
        <div className="sm:text-right"><h1 className="text-xl">Tax invoice</h1><p className="price mt-2">No. {v.invoice_no}</p><p>Date: {formatDate(v.issued_at)}</p><p className="price">Order: {o.order_no}</p></div>
      </header>
      <p className="py-4"><strong>Bill to:</strong> {b ? `${b.recipient}, ${[b.line1, b.line2, b.city, b.state].filter(Boolean).join(", ")} ${b.pincode}. ${b.phone}` : "Store pickup customer"}</p>
      <div className="overflow-x-auto">
        <table className="price w-full border-collapse text-left">
          <thead><tr>{["Item", "HSN", "Batch", "Expiry", "Qty", "MRP", "Rate", "Disc.", "GST %", "Taxable", "GST", "Amount"].map((h) => <th key={h} scope="col" className={`${cell} bg-porcelain font-semibold`}>{h}</th>)}</tr></thead>
          <tbody>
            {o.order_items.map((i) => {
              const batches = i.stock_reservations.flatMap((r) => r.batches ?? []);
              return (
                <tr key={i.id}>
                  <td className={cell}>{i.name}<br />{i.pack_size}{i.schedule !== "OTC" && ` (Sch. ${i.schedule})`}</td><td className={cell}>{i.hsn}</td>
                  <td className={cell}>{batches.map((x) => x.batch_no).join(", ")}</td><td className={cell}>{batches.map((x) => x.expiry.slice(0, 7)).join(", ")}</td>
                  <td className={cell}>{i.qty}</td><td className={cell}>{rupees(i.mrp)}</td><td className={cell}>{rupees(i.unit_price)}</td><td className={cell}>{rupees(i.discount)}</td>
                  <td className={cell}>{i.gst_rate}</td><td className={cell}>{rupees(i.line_total - i.tax)}</td><td className={cell}>{rupees(i.tax)}</td><td className={cell}>{rupees(i.line_total)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <dl className="price mt-5 ml-auto grid max-w-64 grid-cols-[1fr_auto] gap-x-6 gap-y-1">
        <dt>Taxable value</dt><dd className="text-right">{rupees(v.taxable - o.delivery_fee)}</dd>
        {inter ? <><dt>IGST</dt><dd className="text-right">{rupees(v.igst)}</dd></> : <><dt>CGST</dt><dd className="text-right">{rupees(v.cgst)}</dd><dt>SGST</dt><dd className="text-right">{rupees(v.sgst)}</dd></>}
        {o.delivery_fee > 0 && <><dt>Delivery</dt><dd className="text-right">{rupees(o.delivery_fee)}</dd></>}
        <dt className="border-t border-mist pt-1 text-base font-semibold">Total (₹)</dt><dd className="border-t border-mist pt-1 text-right text-base font-semibold">{rupees(v.total)}</dd>
      </dl>
      <footer className="mt-10 flex flex-wrap justify-between gap-6 border-t border-mist pt-4"><p>Registered pharmacist: {s.pharmacist_name}<br />Reg. no. {s.pharmacist_reg_no}</p><p className="self-end">Signature: ____________________</p></footer>
    </article>
  );
}
