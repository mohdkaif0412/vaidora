import type { Metadata } from "next";
import Link from "next/link";
import { ProductTable } from "@/components/admin/product-table";
import { first, PageHead, Tabs } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { requireStaff } from "@/lib/auth";
import { userClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Products" };
export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireStaff("owner", "pharmacist", "staff");
  const archived = first((await searchParams).view) === "archived";
  const db = await userClient();
  let query = db.from("products").select("id, name, schedule, mrp, price, form, is_featured, brands(name), categories(name)").order("name").limit(1000);
  query = archived ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  const [products, stock] = await Promise.all([query, db.from("batches").select("product_id, qty_on_hand")]);
  if (products.error) throw products.error;
  if (stock.error) throw stock.error;
  const onHand = new Map<string, number>();
  for (const b of stock.data) onHand.set(b.product_id, (onHand.get(b.product_id) ?? 0) + b.qty_on_hand);
  return (
    <>
      <PageHead title="Products">
        <a download href="/admin/export?report=products" className={buttonClass("secondary")}>Export CSV</a><Link href="/admin/products/import" className={buttonClass("secondary")}>Import CSV</Link><Link href="/admin/products/new" className={buttonClass()}>Add product</Link>
      </PageHead>
      <Tabs label="View" current={archived ? "archived" : "live"} items={[{ key: "live", label: "On sale", href: "/admin/products" }, { key: "archived", label: "Archived", href: "/admin/products?view=archived" }]} />
      <ProductTable rows={products.data.map((p) => ({ id: p.id, name: p.name, brand: p.brands.name, category: p.categories.name, schedule: p.schedule, mrp: p.mrp, price: p.price, stock: onHand.get(p.id) ?? 0 }))} />
    </>
  );
}
