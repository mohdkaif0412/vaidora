import { z } from "zod";

const optional = z.string().trim().max(2000).nullish().transform((v) => v || null);
export const FORMS = ["tablet", "capsule", "syrup", "sachet", "lozenge", "balm", "gel", "lotion", "wash", "cream", "wipes", "drops", "cleanser", "device", "ointment", "liquid", "dressing"] as const;
export const productSchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(160),
  slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Lowercase letters, numbers and hyphens only"),
  brand_id: z.uuid("Choose a brand"), category_id: z.uuid("Choose a category"),
  manufacturer: z.string().trim().min(2, "Enter the manufacturer").max(200),
  form: z.enum(FORMS, "Choose a form"), pack_size: z.string().trim().min(1, "Enter the pack size").max(120),
  schedule: z.enum(["OTC", "H", "H1", "X"], "Choose a schedule"),
  mrp: z.number("Enter the MRP").positive("Enter the MRP").max(1_000_000), price: z.number("Enter the price").positive("Enter the price").max(1_000_000),
  gst_rate: z.number("Enter the GST rate").min(0).max(40), hsn: z.string().trim().regex(/^\d{4,8}$/, "4 to 8 digits"),
  storage: optional, storage_hi: optional, usage_info: optional, usage_info_hi: optional,
  pack_type_3d: z.enum(["bottle", "box", "tube", "strip", "device"]), label_colour: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Choose a colour"),
  low_stock_at: z.number().int().min(0).max(10000), max_per_order: z.number().int().min(1).max(50),
  is_featured: z.boolean(),
  salts: z.array(z.object({ name: z.string().trim().min(2, "Enter the salt").max(120), strength: z.string().trim().max(60) })).max(20),
})
  .refine((p) => p.price <= p.mrp, { path: ["price"], message: "The price can't be more than the MRP" })
  .refine((p) => !p.is_featured || p.schedule === "OTC", { path: ["is_featured"], message: "Only non-prescription products can be featured" })
  .refine((p) => new Set(p.salts.map((s) => s.name.toLowerCase())).size === p.salts.length, { path: ["salts"], message: "Each salt can appear once" });
export type ProductInput = z.input<typeof productSchema>;
export const CSV_COLUMNS = ["slug", "name", "brand", "category", "manufacturer", "salts", "form", "pack_size", "schedule", "mrp", "price", "gst_rate", "hsn", "storage", "storage_hi", "usage_info", "usage_info_hi", "pack_type_3d", "label_colour", "low_stock_at", "max_per_order", "is_featured"] as const;
