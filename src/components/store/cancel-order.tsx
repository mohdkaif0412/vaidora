"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { cancelOrder } from "@/lib/shop-actions";

export function CancelOrder({ orderId, t, errors }: { orderId: string; t: { cancel: string; cancelSure: string; keep: string }; errors: Record<string, string> }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  if (!asking) return <Button variant="quiet" onClick={() => setAsking(true)}>{t.cancel}</Button>;
  return (
    <div role="group" aria-label={t.cancelSure} className="flex flex-wrap items-center gap-2 rounded-md bg-porcelain p-3">
      <span className="font-semibold">{t.cancelSure}</span>
      <Button variant="secondary" disabled={pending} onClick={() => start(async () => { const r = await cancelOrder(orderId); if (r.error) setError(errors[r.error] ?? errors.UNKNOWN); })}>{t.cancel}</Button>
      <Button variant="quiet" autoFocus onClick={() => setAsking(false)}>{t.keep}</Button>
      <p role="alert" className="text-danger">{error}</p>
    </div>
  );
}
