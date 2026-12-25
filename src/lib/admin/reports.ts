import "server-only";
import type { StaffRole } from "@/lib/auth";
import { CSV_COLUMNS } from "@/lib/admin/product-schema";
import { rupees } from "@/lib/format";
import { userClient } from "@/lib/supabase/server";

type Cell = string | number | null;
export type Report = { head: string[]; rows: Cell[][] };
type Def = { title: string; roles: StaffRole[]; dated: boolean; note?: string; run: (from: string, to: string) => Promise<Report> };
function must<T>({ data, error }: { data: T | null; error: { message: string } | null }): T { if (error || data === null) throw new Error(error?.message ?? "no data"); return data; }

export const REPORTS: Record<string, Def> = {
  sales: { title: "Sales", roles: ["owner"], dated: true, note: "From issued invoices. Cancelled and refunded orders are left out.", run: async (f, t) => ({ head: ["Date", "Orders", "Units", "Subtotal", "Discount", "Delivery", "GST included", "Total"], rows: must(await (await userClient()).rpc("report_sales", { p_from: f, p_to: t })).map((r) => [r.day, r.orders, r.items, rupees(r.subtotal), rupees(r.discount), rupees(r.delivery), rupees(r.gst), rupees(r.total)]) }) },
  gst: { title: "GST", roles: ["owner"], dated: true, note: "Goods only, by HSN and rate. Delivery charges aren't included; ask your accountant how to treat them.", run: async (f, t) => ({ head: ["HSN", "Rate %", "Units", "Taxable", "CGST", "SGST", "IGST", "Total"], rows: must(await (await userClient()).rpc("report_gst", { p_from: f, p_to: t })).map((r) => [r.hsn, r.gst_rate, r.qty, rupees(r.taxable), rupees(r.cgst), rupees(r.sgst), rupees(r.igst), rupees(r.total)]) }) },
  stock: { title: "Stock and expiry", roles: ["owner", "pharmacist"], dated: false, run: async () => ({ head: ["Product", "Schedule", "Batch", "Expiry", "Days left", "On hand", "Held", "MRP", "Purchase price"], rows: must(await (await userClient()).rpc("admin_stock", {})).map((r) => [r.product, r.schedule, r.batch_no, r.expiry, r.days_left, r.qty_on_hand, r.qty_reserved, rupees(r.mrp), r.purchase_price === null ? "" : rupees(r.purchase_price)]) }) },
  h1: { title: "Schedule H1 register", roles: ["owner", "pharmacist"], dated: true, run: async (f, t) => ({ head: ["Approved", "Order", "Status", "Patient", "Doctor", "Written on", "Medicine", "Quantity", "Pharmacist reg. no."], rows: must(await (await userClient()).from("h1_register").select("*").gte("approved_at", `${f}T00:00:00+05:30`).lte("approved_at", `${t}T23:59:59+05:30`).order("approved_at")).map((r) => [(r.approved_at ?? "").slice(0, 10), r.order_no, r.order_status, r.patient_name, r.doctor_name, r.prescribed_on, r.medicine, r.qty, r.pharmacist_reg_no]) }) },
};

export async function productCsv(): Promise<Report> {
  const data = must(await (await userClient()).from("products").select("*, brands(slug), categories(slug), product_salts(strength, salts(name))").is("archived_at", null).order("slug"));
  return { head: [...CSV_COLUMNS], rows: data.map((p) => CSV_COLUMNS.map((c): Cell => c === "brand" ? p.brands.slug : c === "category" ? p.categories.slug : c === "salts" ? p.product_salts.map((s) => `${s.salts.name}|${s.strength}`).join(";") : c === "mrp" || c === "price" ? rupees(p[c]) : c === "is_featured" ? String(p.is_featured) : p[c])) };
}
/** Cells starting with = + - @ can run as formulas in a spreadsheet, so they get a leading apostrophe. */
export function toCsv({ head, rows }: Report) {
  const cell = (v: Cell) => { let s = String(v ?? ""); if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
  return `\uFEFF${[head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
}
