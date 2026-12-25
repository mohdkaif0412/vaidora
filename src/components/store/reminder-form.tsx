"use client";

import { BellRing } from "lucide-react";
import { useState, useTransition } from "react";
import { saveReminder } from "@/lib/shop-actions";

export function ReminderForm({ productId, t, errors }: { productId: string; t: Record<"remind" | "every" | "days" | "remindSet" | "remindSave", string>; errors: Record<string, string> }) {
  const [message, setMessage] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <form className="grid gap-3 border-t border-mist pt-8" action={(f) => start(async () => {
      const r = await saveReminder(productId, Number(f.get("days")));
      setMessage(r.error ? errors[r.error] ?? errors.UNKNOWN : t.remindSet);
    })}>
      <h2 className="flex items-center gap-2 text-xl"><BellRing className="size-5 text-coral" aria-hidden="true" />{t.remind}</h2>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-3">{t.every}
          <select name="days" defaultValue="30" className="price min-h-12 rounded-md border border-line-strong bg-white px-3">{[7, 15, 30, 45, 60, 90].map((d) => <option key={d} value={d}>{d} {t.days}</option>)}</select>
        </label>
        <button disabled={pending} className="min-h-12 rounded-md border border-line-strong bg-white px-5 font-semibold hover:border-green">{t.remindSave}</button>
      </div>
      <p role="status">{message}</p>
    </form>
  );
}
