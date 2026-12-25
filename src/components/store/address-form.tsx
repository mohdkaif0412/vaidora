"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import type { ShopDictionary } from "@/lib/i18n/shop-en";
import { addressSchema, STATES, type AddressInput } from "@/lib/schemas";
import { saveAddress } from "@/lib/shop-actions";

export function AddressForm({ t, errors, onSaved, onCancel }: { t: ShopDictionary["checkout"]; errors: Record<string, string>; onSaved?: (id: string) => void; onCancel?: () => void }) {
  const [failed, setFailed] = useState<string>();
  const { register, handleSubmit, reset, formState } = useForm<AddressInput, unknown, AddressInput>({
    resolver: zodResolver(addressSchema, undefined, { raw: true }), mode: "onTouched", defaultValues: { recipient: "", phone: "", line1: "", line2: "", city: "", pincode: "" },
  });
  const bad = (k: keyof AddressInput) => formState.errors[k] && t.fieldErrors[k];
  const save = handleSubmit(async (values) => {
    const r = await saveAddress(values);
    if (r.error !== undefined) return setFailed(errors[r.error] ?? errors.UNKNOWN);
    reset();
    onSaved?.(r.id);
  });
  return (
    <form onSubmit={save} noValidate className="grid gap-5 rounded-lg border-2 border-mist bg-white p-5 sm:p-6">
      <FormError>{failed}</FormError>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="recipient" label={t.fields.recipient} autoComplete="name" error={bad("recipient")} {...register("recipient")} />
        <Field id="phone" label={t.fields.phone} type="tel" inputMode="tel" autoComplete="tel" error={bad("phone")} {...register("phone")} />
      </div>
      <Field id="line1" label={t.fields.line1} autoComplete="address-line1" error={bad("line1")} {...register("line1")} />
      <Field id="line2" label={t.fields.line2} autoComplete="address-line2" error={bad("line2")} {...register("line2")} />
      <div className="grid gap-5 sm:grid-cols-3">
        <Field id="pincode" label={t.fields.pincode} inputMode="numeric" maxLength={6} autoComplete="postal-code" error={bad("pincode")} {...register("pincode")} />
        <Field id="city" label={t.fields.city} autoComplete="address-level2" error={bad("city")} {...register("city")} />
        <div className="grid content-start gap-2">
          <label htmlFor="state" className="font-semibold">{t.fields.state}</label>
          <select id="state" autoComplete="address-level1" defaultValue="" aria-invalid={Boolean(bad("state")) || undefined} className={`min-h-12 w-full rounded-md border bg-white px-3 ${bad("state") ? "border-danger" : "border-line-strong"}`} {...register("state")}>
            <option value="" disabled>{t.fields.choose}</option>{STATES.map((s) => <option key={s}>{s}</option>)}
          </select>
          {bad("state") && <p className="text-sm font-medium text-danger">{bad("state")}</p>}
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="secondary" disabled={formState.isSubmitting}>{formState.isSubmitting ? t.saving : t.saveAddress}</Button>
        {onCancel && <Button variant="quiet" onClick={onCancel}>{t.cancel}</Button>}
      </div>
    </form>
  );
}
