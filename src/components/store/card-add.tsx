"use client";

import { Minus, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { setQuantity } from "@/lib/shop-actions";

type Words = Record<"add" | "adding" | "added" | "qty" | "less" | "more" | "addShort", string>;

/** "Add" turns into a stepper in place, so several items can be collected without leaving the list. */
export function CardAdd({ productId, name, max, t, errors }: { productId: string; name: string; max: number; t: Words; errors: Record<string, string> }) {
  const [qty, setQty] = useState(0);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const change = (next: number) => start(async () => {
    const before = qty;
    setQty(next);
    const r = before === 0 ? await setQuantity(productId, 1, "add") : await setQuantity(productId, next);
    setError(r.error && (errors[r.error] ?? errors.UNKNOWN));
    if (r.error) setQty(before);
  });
  const round = "grid size-11 place-items-center rounded-full hover:bg-green-hover disabled:opacity-50";
  return (
    <div className="relative z-10 grow sm:grow-0">
      {qty === 0 ? (
        <button type="button" onClick={() => change(1)} disabled={pending} aria-label={`${t.addShort}: ${name}`} className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full bg-green px-5 font-semibold text-white transition-colors hover:bg-green-hover">
          <Plus className="size-5" strokeWidth={2.6} aria-hidden="true" />{t.addShort}
        </button>
      ) : (
        <div role="group" aria-label={`${t.qty}: ${name}`} className="on-green flex min-h-11 items-center justify-between rounded-full bg-green text-white">
          <button type="button" className={round} disabled={pending} aria-label={t.less} onClick={() => change(qty - 1)}><Minus className="size-4" strokeWidth={2.6} aria-hidden="true" /></button>
          <output className="price min-w-5 text-center font-bold">{qty}</output>
          <button type="button" className={round} disabled={pending || qty >= max} aria-label={t.more} onClick={() => change(qty + 1)}><Plus className="size-4" strokeWidth={2.6} aria-hidden="true" /></button>
        </div>
      )}
      <p role="status" className={error ? "mt-1 text-sm font-medium text-danger" : "sr-only"}>{error ?? (qty > 0 ? t.added : "")}</p>
    </div>
  );
}
