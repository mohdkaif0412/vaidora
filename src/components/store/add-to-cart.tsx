"use client";

import { Check, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/button";
import type { ShopDictionary } from "@/lib/i18n/shop-en";
import { setQuantity } from "@/lib/shop-actions";
import { dropInBasket } from "@/lib/stage";

type Words = { t: Pick<ShopDictionary["product"], "add" | "adding" | "added" | "viewCart" | "qty" | "less" | "more">; errors: ShopDictionary["errors"] };

export function Stepper({ value, max, onChange, t, disabled }: { value: number; max: number; onChange: (n: number) => void; t: Words["t"]; disabled?: boolean }) {
  const cls = "grid size-12 place-items-center rounded-full hover:bg-green-tint disabled:opacity-40";
  return (
    <div role="group" aria-label={t.qty} className="inline-flex items-center rounded-full border-2 border-mist bg-white">
      <button type="button" className={cls} aria-label={t.less} disabled={disabled || value <= 1} onClick={() => onChange(value - 1)}><Minus className="size-4" aria-hidden="true" /></button>
      <output className="price min-w-8 text-center font-semibold">{value}</output>
      <button type="button" className={cls} aria-label={t.more} disabled={disabled || value >= max} onClick={() => onChange(value + 1)}><Plus className="size-4" aria-hidden="true" /></button>
    </div>
  );
}

export function AddToCart({ productId, name, max, cartHref, t, errors, compact = false }: Words & { productId: string; name: string; max: number; cartHref: string; compact?: boolean }) {
  const [qty, setQty] = useState(1);
  const [state, setState] = useState<{ done?: boolean; error?: string }>({});
  const [pending, start] = useTransition();
  const add = () => start(async () => {
    const r = await setQuantity(productId, qty, "add");
    setState(r.error ? { error: errors[r.error] ?? errors.UNKNOWN } : { done: true });
    if (!r.error && !compact) dropInBasket();
  });
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-3">
        {!compact && <Stepper value={qty} max={max} onChange={setQty} t={t} />}
        <button type="button" onClick={add} disabled={pending} className={buttonClass(compact ? "secondary" : "primary", compact ? "w-full" : "flex-1")} aria-label={compact ? `${t.add}: ${name}` : undefined}>
          {compact && state.done && !pending ? <><Check className="size-5" aria-hidden="true" />{t.added.split(" ")[0]}</> : pending ? t.adding : t.add}
        </button>
      </div>
      <p role="status" className={compact && !state.error ? "sr-only" : "min-h-6"}>
        {state.error && <span className="font-medium text-danger">{state.error}</span>}
        {state.done && !state.error && <>{t.added}. {!compact && <Link href={cartHref} className="font-semibold underline underline-offset-4">{t.viewCart}</Link>}</>}
      </p>
    </div>
  );
}
