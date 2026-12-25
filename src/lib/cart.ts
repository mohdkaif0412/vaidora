import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { z } from "zod";
import { getUser } from "@/lib/auth";
import { userClient } from "@/lib/supabase/server";

const COOKIE = "vd_cart";
const guestSchema = z.record(z.uuid(), z.int().min(1).max(50));

export async function readGuestCart(): Promise<Record<string, number>> {
  try {
    const parsed = guestSchema.safeParse(JSON.parse((await cookies()).get(COOKIE)?.value ?? "{}"));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}
export async function writeGuestCart(items: Record<string, number>) {
  const store = await cookies();
  if (!Object.keys(items).length) store.delete(COOKIE);
  else store.set(COOKIE, JSON.stringify(items), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https"), maxAge: 2_592_000, path: "/" });
}

const getQuantities = cache(async (): Promise<Record<string, number>> => {
  if (!(await getUser())) return readGuestCart();
  const { data, error } = await (await userClient()).from("cart_items").select("product_id, qty");
  if (error) throw error;
  return Object.fromEntries(data.map((r) => [r.product_id, r.qty]));
});

export const getCartCount = async () => Object.values(await getQuantities()).reduce((a, b) => a + b, 0);

export async function getCart() {
  const quantities = await getQuantities();
  const ids = Object.keys(quantities);
  if (!ids.length) return [];
  const db = await userClient();
  const [products, stock] = await Promise.all([
    db.from("products").select("id, slug, name, form, pack_size, schedule, mrp, price, pack_type_3d, label_colour, max_per_order, brands(name)").in("id", ids).is("archived_at", null).order("name"),
    db.from("product_stock").select("product_id, available").in("product_id", ids),
  ]);
  if (products.error) throw products.error;
  if (stock.error) throw stock.error;
  const available = new Map(stock.data.map((s) => [s.product_id, s.available ?? 0]));
  return products.data.map((p) => ({ ...p, qty: quantities[p.id], available: available.get(p.id) ?? 0 }));
}
export type CartLine = Awaited<ReturnType<typeof getCart>>[number];

/** Moves what a visitor collected before signing in into their account. */
export async function mergeGuestCart(userId: string) {
  const guest = await readGuestCart();
  const db = await userClient();
  // One at a time, so a product that has since become unavailable doesn't lose the others.
  for (const [product_id, qty] of Object.entries(guest)) {
    await db.from("cart_items").upsert({ user_id: userId, product_id, qty }, { onConflict: "user_id,product_id" });
  }
  await writeGuestCart({});
}
