import "server-only";
import { z } from "zod";
import { cacheLife, cacheTag } from "next/cache";
import { env } from "@/lib/env";
import { publicClient } from "@/lib/supabase/server";

export async function getSettings() {
  "use cache";
  cacheTag("settings");
  cacheLife("hours");
  const { data, error } = await publicClient().from("store_settings").select("*").single();
  if (error) throw error;
  return data;
}

export async function getCategories() {
  "use cache";
  cacheTag("categories");
  cacheLife("hours");
  const { data, error } = await publicClient()
    .from("categories").select("id, slug, name, name_hi, description, description_hi").order("sort");
  if (error) throw error;
  return data;
}

export async function getFacets() {
  "use cache";
  cacheTag("products");
  cacheLife("hours");
  const db = publicClient();
  const [brands, forms] = await Promise.all([
    db.from("brands").select("slug, name").order("name"),
    db.from("products").select("form"),
  ]);
  if (brands.error) throw brands.error;
  if (forms.error) throw forms.error;
  return { brands: brands.data, forms: [...new Set(forms.data.map((f) => f.form))].sort() };
}

export async function getProduct(slug: string) {
  "use cache";
  cacheTag("products");
  cacheLife("hours");
  const { data, error } = await publicClient().from("products")
    .select("id, slug, name, manufacturer, composition, composition_key, form, pack_size, schedule, mrp, price, storage, storage_hi, usage_info, usage_info_hi, pack_type_3d, label_colour, max_per_order, brands(name, slug), categories(name, name_hi, slug), product_images(path, alt, sort)")
    .eq("slug", slug).is("archived_at", null).order("sort", { referencedTable: "product_images" }).maybeSingle();
  if (error) throw error;
  return data;
}
export type Product = NonNullable<Awaited<ReturnType<typeof getProduct>>>;

export async function getAlternatives(id: string, key: string, form: string) {
  "use cache";
  cacheTag("products");
  cacheLife("hours");
  const { data, error } = await publicClient().from("products")
    .select("id, slug, name, pack_size, price, brands(name)").eq("composition_key", key).eq("form", form).neq("id", id).is("archived_at", null).order("price").limit(6);
  if (error) throw error;
  return data;
}

export async function getProductSlugs() {
  "use cache";
  cacheTag("products");
  cacheLife("hours");
  const { data, error } = await publicClient().from("products").select("slug, updated_at").is("archived_at", null).order("slug");
  if (error) throw error;
  return data;
}

export async function getFaqs() {
  "use cache";
  cacheTag("content");
  cacheLife("hours");
  const { data, error } = await publicClient().from("faqs").select("id, question, question_hi, answer, answer_hi").eq("active", true).order("sort");
  if (error) throw error;
  return data;
}

export async function getBanners() {
  "use cache";
  cacheTag("content");
  cacheLife("minutes");
  const { data, error } = await publicClient().from("banners")
    .select("id, title, title_hi, body, body_hi, products(slug), categories(slug)").order("sort").limit(3);
  if (error) throw error;
  return data;
}

export const imageUrl = (path: string) => `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/${path}`;

const hoursSchema = z.array(z.object({ days: z.string(), open: z.string(), close: z.string() }));
export const getHours = async () => hoursSchema.parse((await getSettings()).hours);

/** Only products an owner has featured. The database refuses to feature a prescription medicine. */
export async function getFeatured() {
  "use cache";
  cacheTag("products");
  cacheLife("minutes");
  const db = publicClient();
  const { data, error } = await db.from("products")
    .select("id, slug, name, composition, form, pack_size, schedule, mrp, price, pack_type_3d, label_colour, is_demo, brands(name), product_images(path, sort)")
    .eq("is_featured", true).eq("schedule", "OTC").is("archived_at", null).order("name").limit(12);
  if (error) throw error;
  const stock = await db.from("product_stock").select("product_id, available").in("product_id", data.map((p) => p.id));
  if (stock.error) throw stock.error;
  const available = new Map(stock.data.map((s) => [s.product_id, s.available ?? 0]));
  return data.map(({ brands, product_images, ...p }) => ({
    ...p, composition: p.composition ?? "", brand: brands.name, available: available.get(p.id) ?? 0, total: data.length,
    image_path: product_images.toSorted((a, b) => a.sort - b.sort)[0]?.path ?? "",
  })).filter((p) => p.available > 0).slice(0, 8);
}
