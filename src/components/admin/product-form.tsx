"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useFieldArray, useForm, useWatch, type Path } from "react-hook-form";
import { PackArt } from "@/components/store/pack-art";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { saveProduct } from "@/lib/admin/actions";
import { FORMS, productSchema, type ProductInput } from "@/lib/admin/product-schema";

const blank: Partial<ProductInput> = { name: "", slug: "", manufacturer: "", pack_size: "", schedule: undefined, hsn: "3004", gst_rate: 5, pack_type_3d: "box", label_colour: "#00A562", low_stock_at: 10, max_per_order: 10, is_featured: false, salts: [], storage: "", storage_hi: "", usage_info: "", usage_info_hi: "" };
type Named = { id: string; name: string };

export function ProductForm({ id, value, brands, categories, canSetSchedule }: { id: string | null; value?: ProductInput; brands: Named[]; categories: Named[]; canSetSchedule: boolean }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ ok?: string; error?: string }>({});
  const { register, control, handleSubmit, setError, setValue, formState } = useForm<ProductInput, unknown, ProductInput>({ resolver: zodResolver(productSchema, undefined, { raw: true }), defaultValues: value ?? blank, mode: "onTouched" });
  const salts = useFieldArray({ control, name: "salts" });
  const look = useWatch({ control, name: ["pack_type_3d", "label_colour", "name", "form"] });
  const err = (k: keyof ProductInput) => { const e = formState.errors[k]; return e && "message" in e ? (e.message as string) : undefined; };
  const text = (name: Path<ProductInput> & keyof ProductInput, label: string, extra: Partial<React.ComponentProps<typeof Field>> = {}) => <Field id={name} label={label} error={err(name)} {...extra} {...register(name, extra.type === "number" ? { valueAsNumber: true } : {})} />;
  const select = (name: keyof ProductInput & Path<ProductInput>, label: string, options: [string, string][], disabled = false) => (
    <div className="grid content-start gap-2"><label htmlFor={name} className="font-semibold">{label}</label>
      <select id={name} aria-invalid={err(name) ? true : undefined} className={`min-h-12 rounded-md border bg-white px-3 ${err(name) ? "border-danger" : "border-line-strong"} ${disabled ? "pointer-events-none opacity-60" : ""}`} aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : undefined} {...register(name)}><option value="">Choose</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      {err(name) && <p className="text-sm font-medium text-danger">{err(name)}</p>}{disabled && <p className="text-sm text-ink-soft">A pharmacist or owner sets this.</p>}</div>
  );
  const area = (name: "storage" | "storage_hi" | "usage_info" | "usage_info_hi", label: string) => <div className="grid gap-2"><label htmlFor={name} className="font-semibold">{label}</label><textarea id={name} rows={3} className="rounded-md border border-line-strong bg-white px-4 py-3" {...register(name)} /></div>;
  const save = handleSubmit(async (v) => {
    const r = await saveProduct(id, v);
    for (const [k, m] of Object.entries(r.fields ?? {})) setError(k as keyof ProductInput, { message: m });
    setMessage(r);
    if (r.ok && !id) router.push(`/admin/products/${r.id}`);
  }, () => setMessage({ error: "Check the highlighted fields." }));
  const box = "grid gap-5 rounded-lg border border-mist bg-white p-5 sm:p-6";
  return (
    <form onSubmit={save} noValidate className="grid items-start gap-6 xl:grid-cols-[1.6fr_1fr]">
      <div className="grid gap-6">
        <fieldset className={box}><legend className="sr-only">Basics</legend>
          {text("name", "Name")}
          <div className="grid gap-5 sm:grid-cols-2">{text("slug", "Web address name", { hint: "Lowercase, with hyphens" })}{text("manufacturer", "Manufacturer")}{select("brand_id", "Brand", brands.map((b) => [b.id, b.name]))}{select("category_id", "Category", categories.map((c) => [c.id, c.name]))}{select("form", "Form", FORMS.map((f) => [f, f[0].toUpperCase() + f.slice(1)]))}{text("pack_size", "Pack size")}</div>
          {!id && <Button variant="quiet" className="-ml-3 justify-self-start" onClick={() => setValue("slug", (look[2] ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), { shouldValidate: true })}>Make the web address from the name</Button>}
        </fieldset>
        <fieldset className={box}><legend className="float-left mb-4 font-display text-lg font-semibold">Composition</legend>
          <div className="clear-both grid gap-3">
            {salts.fields.map((f, i) => (
              <div key={f.id} className="grid grid-cols-[1fr_auto] items-end gap-3 sm:grid-cols-[1.5fr_1fr_auto]">
                <Field id={`salt-${i}`} label="Salt" error={formState.errors.salts?.[i]?.name?.message} {...register(`salts.${i}.name`)} /><div className="max-sm:col-start-1"><Field id={`strength-${i}`} label="Strength" {...register(`salts.${i}.strength`)} /></div>
                <Button variant="quiet" aria-label={`Remove salt ${i + 1}`} onClick={() => salts.remove(i)}><Trash2 className="size-5" /></Button>
              </div>
            ))}
            {formState.errors.salts?.root?.message && <p className="text-danger">{formState.errors.salts.root.message}</p>}
            <Button variant="secondary" className="justify-self-start" onClick={() => salts.append({ name: "", strength: "" })}>Add salt</Button>
          </div>
        </fieldset>
        <fieldset className={box}><legend className="sr-only">Information</legend>{area("usage_info", "How to use")}{area("usage_info_hi", "How to use, in Hindi")}{area("storage", "Storage")}{area("storage_hi", "Storage, in Hindi")}</fieldset>
      </div>
      <div className="grid gap-6">
        <fieldset className={box}><legend className="sr-only">Price and rules</legend>
          {select("schedule", "Schedule", [["OTC", "OTC: no prescription"], ["H", "Schedule H"], ["H1", "Schedule H1"], ["X", "Schedule X: never sold online"]], !canSetSchedule && Boolean(id))}
          <div className="grid gap-5 sm:grid-cols-2">{text("mrp", "MRP (₹)", { type: "number", step: "0.01" })}{text("price", "Selling price (₹)", { type: "number", step: "0.01" })}{text("gst_rate", "GST rate (%)", { type: "number", step: "0.01" })}{text("hsn", "HSN code")}{text("low_stock_at", "Low stock alert at", { type: "number" })}{text("max_per_order", "Most per order", { type: "number" })}</div>
          <div><label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" className="size-5 accent-green" {...register("is_featured")} />Feature on the home page</label>{err("is_featured") && <p className="text-sm font-medium text-danger">{err("is_featured")}</p>}</div>
        </fieldset>
        <fieldset className={box}><legend className="sr-only">Pack appearance</legend>
          <PackArt kind={look[0] || "box"} colour={/^#[0-9a-f]{6}$/i.test(look[1] ?? "") ? look[1] : "#00A562"} name={look[2] || "Brand Name"} form={look[3]} className="mx-auto w-52" />
          {select("pack_type_3d", "3D pack", [["bottle", "Bottle"], ["box", "Box"], ["tube", "Tube"], ["strip", "Strip"], ["device", "Device"]])}
          <Field id="label_colour" type="color" label="Label colour" className="cursor-pointer p-1.5" error={err("label_colour")} {...register("label_colour")} />
        </fieldset>
        <div className="flex flex-wrap items-center gap-4"><Button type="submit" disabled={formState.isSubmitting}>{formState.isSubmitting ? "Saving…" : "Save product"}</Button><p role="status" className={message.error ? "font-medium text-danger" : "font-medium"}>{message.error ?? message.ok}</p></div>
      </div>
    </form>
  );
}
