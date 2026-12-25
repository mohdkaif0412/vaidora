"use server";

import { randomUUID } from "node:crypto";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { explain, type State } from "@/lib/admin/errors";
import { productSchema, type ProductInput } from "@/lib/admin/product-schema";
import { RESOURCES } from "@/lib/admin/resources";
import { requireStaff } from "@/lib/auth";
import { deliverSoon } from "@/lib/notify";
import { refundOrder } from "@/lib/payments";
import { adminClient, userClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";

const text = (max = 200) => z.string().trim().max(max);
const id = z.uuid();
const rupees = z.string().trim().regex(/^\d{1,8}(\.\d{1,2})?$/, "Enter an amount in rupees").transform((v) => Math.round(Number(v) * 100));
const day = z.iso.date();
const fieldErrors = (e: z.ZodError) => Object.fromEntries(e.issues.map((i) => [String(i.path[0]), i.message]));

// ---------------------------------------------------------------- simple lists
export async function saveResource(_: State, form: FormData): Promise<State> {
  const r = RESOURCES[String(form.get("_resource"))];
  if (!r) return { error: "Unknown list" };
  await requireStaff(...r.roles);
  const row: Record<string, unknown> = {};
  const fields: Record<string, string> = {};
  for (const f of r.fields) {
    const raw = String(form.get(f.name) ?? "").trim();
    if (f.type === "check") { row[f.name] = form.get(f.name) === "on"; continue; }
    if (!raw) {
      if (f.required) fields[f.name] = "This is needed.";
      else if (f.name === "min_subtotal") row[f.name] = 0;
      else row[f.name] = null;
      continue;
    }
    const schema = f.type === "money" ? rupees : f.type === "int" ? z.string().regex(/^\d{1,9}$/, "Enter a whole number").transform(Number)
      : f.type === "datetime" ? z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/).transform((v) => new Date(`${v}:00+05:30`).toISOString())
      : f.type === "select" ? (f.options ? z.enum(f.options.map(([v]) => v) as [string]) : id) : text(f.type === "textarea" ? 2000 : 200);
    const parsed = schema.safeParse(raw);
    if (parsed.success) row[f.name] = parsed.data;
    else fields[f.name] = parsed.error.issues[0].message;
  }
  if (Object.keys(fields).length) return { fields, error: "Check the highlighted fields." };
  const key = String(form.get("_id") ?? "");
  // The table name comes from the fixed list above, never from the request.
  const table = (await userClient()).from(r.table as "brands");
  const { data, error } = key
    ? await table.update(row as never).eq(r.id as "id", key).select(r.id as "id")
    : await table.insert(row as never).select(r.id as "id");
  if (error) return { error: explain(error) };
  if (!data.length) return { error: "That record no longer exists, or your role can't change it." };
  updateTag(r.tag);
  redirect(`/admin/manage/${form.get("_resource")}?saved=1`);
}

export async function deleteResource(form: FormData) {
  const name = String(form.get("_resource"));
  const r = RESOURCES[name];
  if (!r?.canDelete) return;
  await requireStaff(...r.roles);
  await (await userClient()).from(r.table as "faqs").delete().eq(r.id as "id", String(form.get("_id")));
  updateTag(r.tag);
  redirect(`/admin/manage/${name}`);
}

// ---------------------------------------------------------------- products
async function syncSalts(productId: string, salts: ProductInput["salts"]) {
  const db = await userClient();
  const names = salts.map((s) => s.name);
  if (names.length) {
    const { error } = await db.from("salts").upsert(names.map((name) => ({ name })), { onConflict: "name", ignoreDuplicates: true });
    if (error) return error;
  }
  const { error: gone } = await db.from("product_salts").delete().eq("product_id", productId);
  if (gone) return gone;
  if (!names.length) return null;
  const { data, error } = await db.from("salts").select("id, name").in("name", names);
  if (error) return error;
  const byName = new Map(data.map((s) => [s.name, s.id]));
  return (await db.from("product_salts").insert(salts.map((s) => ({ product_id: productId, salt_id: byName.get(s.name)!, strength: s.strength })))).error;
}

export async function saveProduct(productId: string | null, raw: ProductInput): Promise<State & { id?: string }> {
  await requireStaff("owner", "pharmacist", "staff");
  const input = productSchema.safeParse(raw);
  if (!input.success) return { error: "Check the highlighted fields.", fields: fieldErrors(input.error) };
  const { salts, mrp, price, ...rest } = input.data;
  const row = { ...rest, mrp: Math.round(mrp * 100), price: Math.round(price * 100), composition: salts.map((s) => `${s.name} ${s.strength}`.trim()).join(" + ") || null };
  const db = await userClient();
  const { data, error } = productId
    ? await db.from("products").update(row).eq("id", id.parse(productId)).select("id").maybeSingle()
    : await db.from("products").insert(row).select("id").maybeSingle();
  if (error) return { error: explain(error) };
  if (!data) return { error: "That product no longer exists." };
  const saltError = await syncSalts(data.id, salts);
  if (saltError) return { error: explain(saltError) };
  updateTag("products");
  refresh();
  return { ok: "Saved", id: data.id };
}

export async function archiveProduct(form: FormData) {
  await requireStaff("owner", "pharmacist", "staff");
  const archive = form.get("archive") === "1";
  const { error } = await (await userClient()).from("products").update({ archived_at: archive ? new Date().toISOString() : null }).eq("id", id.parse(form.get("id")));
  if (error) throw new Error(explain(error));
  updateTag("products");
  refresh();
}

export async function addImages(_: State, form: FormData): Promise<State> {
  await requireStaff("owner", "pharmacist", "staff");
  const productId = id.parse(form.get("id"));
  const db = await userClient();
  const { count } = await db.from("product_images").select("id", { count: "exact", head: true }).eq("product_id", productId);
  let sort = count ?? 0;
  for (const file of form.getAll("images")) {
    if (!(file instanceof File) || !file.size) continue;
    if (sort >= 8) return { error: "A product can have up to 8 photos." };
    if (file.size > 4_000_000) return { error: `${file.name} is over 4 MB.` };
    const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const ext = b[0] === 0xff && b[1] === 0xd8 ? "jpg" : b[0] === 0x89 && b[1] === 0x50 ? "png" : String.fromCharCode(...b.slice(8, 12)) === "WEBP" ? "webp" : null;
    if (!ext) return { error: `${file.name} isn't a JPG, PNG or WebP photo.` };
    const path = `${productId}/${randomUUID()}.${ext}`;
    const up = await db.storage.from("product-images").upload(path, file, { contentType: ext === "jpg" ? "image/jpeg" : `image/${ext}`, cacheControl: "31536000" });
    if (up.error) return { error: "The photo didn't upload. Please try again." };
    const { error } = await db.from("product_images").insert({ product_id: productId, path, alt: text(160).parse(form.get("alt") ?? ""), sort: sort++ });
    if (error) return { error: explain(error) };
  }
  updateTag("products");
  refresh();
  return { ok: "Photos added" };
}
export async function removeImage(form: FormData) {
  await requireStaff("owner", "pharmacist", "staff");
  const db = await userClient();
  const { data } = await db.from("product_images").delete().eq("id", id.parse(form.get("image"))).select("path").maybeSingle();
  if (data) await db.storage.from("product-images").remove([data.path]);
  updateTag("products");
  refresh();
}

export type ImportRow = { line: number; data: Record<string, string> };
/** Checks every row first. Nothing is written unless all rows are valid. */
export async function importProducts(rows: ImportRow[], commit: boolean): Promise<State & { problems?: string[]; count?: number }> {
  await requireStaff("owner", "pharmacist", "staff");
  if (!rows.length || rows.length > 1000) return { error: "Use a file with 1 to 1,000 products." };
  const db = await userClient();
  const [brands, categories, existing] = await Promise.all([db.from("brands").select("id, slug"), db.from("categories").select("id, slug"), db.from("products").select("id, slug")]);
  if (brands.error || categories.error || existing.error) return { error: "Couldn't read the catalogue. Please try again." };
  const brand = new Map(brands.data.map((b) => [b.slug, b.id])), category = new Map(categories.data.map((c) => [c.slug, c.id])), known = new Map(existing.data.map((p) => [p.slug, p.id]));
  const problems: string[] = [];
  const seen = new Set<string>();
  const ready: ProductInput[] = [];
  for (const { line, data: d } of rows) {
    const say = (m: string) => problems.push(`Line ${line}: ${m}`);
    if (!brand.has(d.brand)) say(`brand "${d.brand}" doesn't exist`);
    if (!category.has(d.category)) say(`category "${d.category}" doesn't exist`);
    if (seen.has(d.slug)) say(`"${d.slug}" appears twice`);
    seen.add(d.slug);
    const parsed = productSchema.safeParse({
      ...d, brand_id: brand.get(d.brand) ?? randomUUID(), category_id: category.get(d.category) ?? randomUUID(), mrp: Number(d.mrp), price: Number(d.price), gst_rate: Number(d.gst_rate),
      low_stock_at: Number(d.low_stock_at || 10), max_per_order: Number(d.max_per_order || 10), is_featured: d.is_featured === "true",
      salts: (d.salts ?? "").split(";").filter(Boolean).map((s) => { const [name, strength = ""] = s.split("|"); return { name, strength }; }),
    });
    if (parsed.success) ready.push(parsed.data);
    else for (const i of parsed.error.issues) say(`${String(i.path[0])}: ${i.message}`);
  }
  if (problems.length) return { error: `${problems.length} problem${problems.length > 1 ? "s" : ""} found. Nothing was imported.`, problems: problems.slice(0, 50) };
  if (!commit) return { ok: "ready", count: ready.length };
  let count = 0;
  for (const p of ready) {
    const r = await saveProduct(known.get(p.slug) ?? null, p);
    if (r.error) return { error: `Stopped at "${p.slug}" after ${count} products: ${r.error}` };
    count++;
  }
  return { ok: "imported", count };
}

// ---------------------------------------------------------------- stock
export async function receiveBatch(_: State, form: FormData): Promise<State> {
  await requireStaff("owner", "pharmacist", "staff");
  const input = z.object({ product: id, batch_no: text(60).min(1, "Enter the batch number"), expiry: day, qty: z.coerce.number().int().min(1, "Enter a quantity").max(100000), mrp: rupees, purchase: rupees }).safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Check the highlighted fields.", fields: fieldErrors(input.error) };
  const v = input.data;
  const { error } = await (await userClient()).rpc("receive_batch", { p_product: v.product, p_batch_no: v.batch_no, p_expiry: v.expiry, p_qty: v.qty, p_mrp: v.mrp, p_purchase_price: v.purchase });
  if (error) return { error: explain(error) };
  refresh();
  return { ok: `${v.qty} units added.` };
}
export async function adjustBatch(_: State, form: FormData): Promise<State> {
  await requireStaff("owner", "pharmacist", "staff");
  const input = z.object({ batch: id, change: z.coerce.number().int().min(-100000).max(100000).refine((n) => n !== 0, "Enter how many to add or remove"), reason: text().min(3, "Give a reason") }).safeParse(Object.fromEntries(form));
  if (!input.success) return { error: input.error.issues[0].message };
  const { error } = await (await userClient()).rpc("adjust_batch", { p_batch: input.data.batch, p_change: input.data.change, p_reason: input.data.reason });
  if (error) return { error: explain(error) };
  refresh();
  return { ok: "Stock updated." };
}

// ---------------------------------------------------------------- prescriptions and orders
const reviewSchema = z.discriminatedUnion("decision", [
  z.object({ decision: z.literal("approve"), rx: id, doctor: text(120).min(2, "Enter the doctor's name"), patient: text(120).min(2, "Enter the patient's name"), prescribed_on: day, valid_until: day }),
  z.object({ decision: z.literal("reject"), rx: id, reason: text(500).min(3, "Tell the customer why") }),
]);
export async function reviewPrescription(_: State, form: FormData): Promise<State> {
  const staff = await requireStaff("owner", "pharmacist");
  if (!staff.pharmacist_reg_no) return { error: "Only a registered pharmacist can review prescriptions." };
  const input = reviewSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Check the highlighted fields.", fields: fieldErrors(input.error) };
  const v = input.data;
  const items = form.getAll("item").map((x) => { const [order_item_id, qty] = String(x).split(":"); return { order_item_id: id.parse(order_item_id), qty: z.coerce.number().int().positive().parse(qty) }; });
  const db = await userClient();
  const { error } = v.decision === "approve"
    ? await db.rpc("review_prescription", { p_prescription_id: v.rx, p_approve: true, p_doctor_name: v.doctor, p_patient_name: v.patient, p_prescribed_on: v.prescribed_on, p_valid_until: v.valid_until, p_items: items })
    : await db.rpc("review_prescription", { p_prescription_id: v.rx, p_approve: false, p_reject_reason: v.reason });
  if (error) return { error: explain(error) };
  deliverSoon();
  refresh();
  return { ok: v.decision === "approve" ? "Approved and recorded." : "Rejected. The customer will be told why." };
}

const statuses = ["confirmed", "packed", "out_for_delivery", "delivered", "cancelled"] as const satisfies Database["public"]["Enums"]["order_status"][];
export async function moveOrder(_: State, form: FormData): Promise<State> {
  await requireStaff();
  const input = z.object({ order: id, status: z.enum(statuses), reason: text(500).optional() }).safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Choose a status." };
  if (input.data.status === "cancelled" && (input.data.reason ?? "").length < 3) return { error: "Give a reason for cancelling." };
  const { error } = await (await userClient()).rpc("advance_order", { p_order_id: input.data.order, p_status: input.data.status, p_reason: input.data.reason });
  if (error) return { error: explain(error) };
  deliverSoon();
  refresh();
  return { ok: "Status updated." };
}
export async function assignRider(_: State, form: FormData): Promise<State> {
  await requireStaff("owner", "pharmacist", "staff");
  const rider = String(form.get("rider") ?? "");
  const { error } = await (await userClient()).rpc("assign_delivery", { p_order_id: id.parse(form.get("order")), p_staff_id: (rider ? id.parse(rider) : null) as string });
  if (error) return { error: explain(error) };
  refresh();
  return { ok: rider ? "Rider assigned." : "Rider removed." };
}
export async function addNote(_: State, form: FormData): Promise<State> {
  await requireStaff();
  const body = text(1000).min(1).safeParse(form.get("body"));
  if (!body.success) return { error: "Write a note first." };
  const { error } = await (await userClient()).from("order_notes").insert({ order_id: id.parse(form.get("order")), body: body.data });
  if (error) return { error: explain(error) };
  refresh();
  return { ok: "Note added." };
}
export async function refund(_: State, form: FormData): Promise<State> {
  const staff = await requireStaff("owner");
  const orderId = id.parse(form.get("order"));
  const reason = text(200).min(3).safeParse(form.get("reason"));
  if (!reason.success) return { error: "Give a reason for the refund." };
  const db = await userClient();
  const { data: order } = await db.from("orders").select("status, payment_method, payment_status").eq("id", orderId).maybeSingle();
  if (!order || !["cancelled", "delivered"].includes(order.status) || !["paid", "refund_due"].includes(order.payment_status)) return { error: "Only a paid order that is cancelled or delivered can be refunded." };
  if (order.payment_method === "razorpay") {
    try {
      const r = await refundOrder(orderId, reason.data, staff.user_id);
      if (r.error) return { error: r.error };
    } catch (e) { console.error("refund", e); return { error: "Razorpay didn't accept the refund. Check the Razorpay dashboard before trying again." }; }
  } else {
    const { error } = await db.rpc("advance_order", { p_order_id: orderId, p_status: "refunded" });
    if (error) return { error: explain(error) };
    await adminClient().from("orders").update({ payment_status: "refunded" }).eq("id", orderId);
  }
  deliverSoon();
  refresh();
  return { ok: order.payment_method === "razorpay" ? "Refund started with Razorpay." : "Marked as refunded." };
}

// ---------------------------------------------------------------- settings and staff
const settingsSchema = z.object({
  store_name: text().min(2), address: text(300).min(5), state: text(80).min(2), state_code: z.string().regex(/^\d{2}$/, "Two digits, like 07"), phone: z.string().regex(/^\+91\d{10}$/, "Like +919876543210"), whatsapp: z.string().regex(/^91\d{10}$/, "Like 919876543210, with no plus sign"),
  email: z.email("Enter a valid email"), map_url: z.url({ protocol: /^https$/, error: "Paste a full https:// link" }), drug_licence_no: text().min(3), gstin: text(20).min(3), pharmacist_name: text().min(2), pharmacist_reg_no: text().min(3),
  weekday_open: z.iso.time(), weekday_close: z.iso.time(), sunday_open: z.iso.time(), sunday_close: z.iso.time(),
});
export async function saveSettings(_: State, form: FormData): Promise<State> {
  await requireStaff("owner");
  const input = settingsSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Check the highlighted fields.", fields: fieldErrors(input.error) };
  const { weekday_open, weekday_close, sunday_open, sunday_close, ...rest } = input.data;
  const real = form.get("is_real") === "on";
  if (real && (!/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(rest.gstin) || /[[\]]/.test(Object.values(rest).join("")))) return { error: "Some details are still samples, or the GSTIN isn't valid. Replace them before removing the sample marking." };
  const { error } = await (await userClient()).from("store_settings").update({ ...rest, is_placeholder: !real, hours: [{ days: "Mon-Sat", open: weekday_open, close: weekday_close }, { days: "Sun", open: sunday_open, close: sunday_close }] }).eq("id", true);
  if (error) return { error: explain(error) };
  updateTag("settings");
  refresh();
  return { ok: "Saved." };
}

const staffSchema = z.object({ display_name: text(120).min(1, "Enter a name"), role: z.enum(["owner", "pharmacist", "staff", "delivery"]), pharmacist_reg_no: text(60).transform((v) => v || null) })
  .refine((v) => v.role !== "pharmacist" || v.pharmacist_reg_no, { path: ["pharmacist_reg_no"], message: "A pharmacist needs a registration number." });
export async function addStaff(_: State, form: FormData): Promise<State> {
  await requireStaff("owner");
  const email = z.email("Enter a valid email").safeParse(String(form.get("email") ?? "").trim().toLowerCase());
  const input = staffSchema.safeParse(Object.fromEntries(form));
  if (!email.success || !input.success) return { error: "Check the highlighted fields.", fields: { ...(input.error && fieldErrors(input.error)), ...(!email.success && { email: "Enter a valid email" }) } };
  const admin = adminClient();
  const { data: existing, error: lookup } = await admin.rpc("user_id_by_email", { p_email: email.data });
  if (lookup) return { error: explain(lookup) };
  let userId: string | null = existing;
  if (!userId) {
    const { data, error } = await admin.auth.admin.createUser({ email: email.data, email_confirm: true });
    if (error) return { error: "That account couldn't be created. Please try again." };
    userId = data.user.id;
  }
  const { error } = await (await userClient()).from("staff_members").insert({ user_id: userId, ...input.data });
  if (error) return { error: error.code === "23505" ? "That person is already on the staff list." : explain(error) };
  refresh();
  return { ok: `${input.data.display_name} can now sign in from an email sent to ${email.data}.` };
}
export async function updateStaff(_: State, form: FormData): Promise<State> {
  await requireStaff("owner");
  const input = staffSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: input.error.issues[0].message };
  const { error } = await (await userClient()).from("staff_members").update({ ...input.data, active: form.get("active") === "on" }).eq("user_id", id.parse(form.get("user_id")));
  if (error) return { error: explain(error) };
  refresh();
  return { ok: "Saved." };
}
export async function setPassword(_: State, form: FormData): Promise<State> {
  await requireStaff();
  const password = z.string().min(12, "Use at least 12 characters").max(72, "Use at most 72 characters").safeParse(form.get("password"));
  if (!password.success) return { error: password.error.issues[0].message };
  if (password.data !== form.get("again")) return { error: "The two passwords don't match." };
  const { error } = await (await userClient()).auth.updateUser({ password: password.data });
  return error ? { error: "That password wasn't accepted. Try a longer or less common one." } : { ok: "Password saved." };
}
