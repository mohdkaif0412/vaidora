"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { beginPayment, confirmPayment } from "@/lib/shop-actions";

type Success = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type Razorpay = new (options: object) => { open: () => void; on: (event: string, cb: () => void) => void };

/** Razorpay's script loads only when someone chooses to pay. */
function loadCheckout() {
  return new Promise<Razorpay>((resolve, reject) => {
    const w = window as unknown as { Razorpay?: Razorpay };
    if (w.Razorpay) return resolve(w.Razorpay);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => (w.Razorpay ? resolve(w.Razorpay) : reject(new Error("missing")));
    s.onerror = () => { s.remove(); reject(new Error("blocked")); };
    document.head.append(s);
  });
}

export function PayButton({ orderId, email, total, autoStart, t }: { orderId: string; email: string | null; total: string; autoStart: boolean; t: { payNow: string; paying: string; payDone: string; payFailed: string } }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "done" | "failed">("idle");
  const started = useRef(false);
  const pay = useCallback(async () => {
    setState("busy");
    try {
      const [r, Checkout] = await Promise.all([beginPayment(orderId), loadCheckout()]);
      if (r.error !== undefined) return setState("failed");
      const box = new Checkout({
        key: r.checkout.key, order_id: r.checkout.orderId, amount: r.checkout.amount, currency: "INR", name: "Velmeda", prefill: { email: email ?? undefined }, theme: { color: "#00824E" },
        handler: async (s: Success) => { setState("done"); await confirmPayment(s); router.refresh(); },
        modal: { ondismiss: () => setState((v) => (v === "done" ? v : "idle")) },
      });
      box.on("payment.failed", () => setState("failed"));
      box.open();
    } catch { setState("failed"); }
  }, [orderId, email, router]);
  useEffect(() => {
    if (!autoStart || started.current) return;
    started.current = true;
    const id = setTimeout(pay, 0);
    return () => clearTimeout(id);
  }, [autoStart, pay]);
  return (
    <div className="grid justify-items-start gap-3">
      <Button onClick={pay} disabled={state === "busy" || state === "done"}>{state === "busy" ? t.paying : `${t.payNow}: ${total}`}</Button>
      <p role="status" className={state === "failed" ? "font-medium text-danger" : ""}>{state === "failed" ? t.payFailed : state === "done" ? t.payDone : ""}</p>
    </div>
  );
}
