import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ActionForm, AField } from "@/components/admin/action-form";
import { ProductForm } from "@/components/admin/product-form";
import { PageHead, Panel } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { addImages, archiveProduct, removeImage } from "@/lib/admin/actions";
import type { ProductInput } from "@/lib/admin/product-schema";
import { requireStaff } from "@/lib/auth";
import { imageUrl } from "@/lib/store-data";
import { userClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Product" };
export default async function ProductEditPage({ params }: PageProps<"/admin/products/[id]">) {
  const staff = await requireStaff("owner", "pharmacist", "staff");
  const { id } = await params;
  const db = await userClient();
  const [brands, categories] = await Promise.all([db.from("brands").select("id, name").order("name"), db.from("categories").select("id, name").order("sort")]);
  const lists = { brands: brands.data ?? [], categories: categories.data ?? [], canSetSchedule: staff.role !== "staff" };
  if (id === "new") return <><PageHead title="Add product" note="Add stock from Inventory once the product is saved." /><ProductForm id={null} {...lists} /></>;
  if (!z.uuid().safeParse(id).success) notFound();
  const { data: p, error } = await db.from("products").select("*, product_salts(strength, salts(name)), product_images(id, path, alt, sort)").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!p) notFound();
  const value: ProductInput = {
    name: p.name, slug: p.slug, brand_id: p.brand_id, category_id: p.category_id, manufacturer: p.manufacturer, form: p.form as ProductInput["form"], pack_size: p.pack_size, schedule: p.schedule, mrp: p.mrp / 100, price: p.price / 100, gst_rate: p.gst_rate, hsn: p.hsn,
    storage: p.storage, storage_hi: p.storage_hi, usage_info: p.usage_info, usage_info_hi: p.usage_info_hi, pack_type_3d: p.pack_type_3d, label_colour: p.label_colour, low_stock_at: p.low_stock_at, max_per_order: p.max_per_order, is_featured: p.is_featured,
    salts: p.product_salts.map((s) => ({ name: s.salts.name, strength: s.strength })),
  };
  return (
    <>
      <PageHead title={p.name} note={p.archived_at ? "Archived. Customers can't see or buy this." : undefined}>
        <form action={archiveProduct}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="archive" value={p.archived_at ? "0" : "1"} /><Button type="submit" variant="secondary">{p.archived_at ? "Put back on sale" : "Archive"}</Button></form>
      </PageHead>
      <ProductForm id={p.id} value={value} {...lists} />
      <Panel title="Photos" className="mt-6">
        <ul className="mb-5 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          {p.product_images.toSorted((a, b) => a.sort - b.sort).map((im) => (
            <li key={im.id}><div className="relative aspect-square rounded-md border border-mist"><Image src={imageUrl(im.path)} alt={im.alt} fill sizes="160px" className="object-contain p-1" /></div>
              <form action={removeImage}><input type="hidden" name="image" value={im.id} /><button className="min-h-11 underline underline-offset-4" aria-label={`Remove photo: ${im.alt || "no description"}`}>Remove</button></form></li>
          ))}
        </ul>
        <ActionForm action={addImages} submit="Upload photos" variant="secondary" hidden={{ id: p.id }} key={p.product_images.length}>
          <AField id="images" name="images" type="file" multiple accept="image/jpeg,image/png,image/webp" label="JPG, PNG or WebP, up to 4 MB each" className="py-2.5" /><AField id="alt" name="alt" label="What the photos show" hint="Read aloud to people who can't see them" />
        </ActionForm>
      </Panel>
    </>
  );
}
