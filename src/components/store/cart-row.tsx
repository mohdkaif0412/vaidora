"use client";

import { Trash2 } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { setQuantity } from "@/lib/shop-actions";
import { Stepper } from "./add-to-cart";

export function CartRow({ productId, name, qty, max, t, remove, errors }: { productId: string; name: string; qty: number; max: number; t: React.ComponentProps<typeof Stepper>["t"]; remove: string; errors: Record<string, string> }) {
  const [shown, setShown] = useOptimistic(qty);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const change = (n: number) => start(async () => {
    setShown(n);
    const r = await setQuantity(productId, n);
    setError(r.error && (errors[r.error] ?? errors.UNKNOWN));
  });
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Stepper value={shown} max={max} onChange={change} t={t} disabled={pending} />
      <button type="button" disabled={pending} onClick={() => change(0)} aria-label={`${remove}: ${name}`} className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 font-semibold text-ink-soft transition-colors hover:bg-danger-tint hover:text-danger disabled:opacity-50">
        <Trash2 className="size-5" aria-hidden="true" /><span className="max-sm:sr-only">{remove}</span>
      </button>
      <p role="alert" className="w-full text-danger empty:hidden">{error}</p>
    </div>
  );
}
