"use client";

import { useState, useTransition } from "react";
import { money } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { shopEn } from "@/lib/i18n/shop-en";
import { shopHi } from "@/lib/i18n/shop-hi";
import { checkPincode } from "@/lib/shop-actions";

export function PincodeCheck({ t, lang }: { lang: Locale; t: { pincode: string; check: string; pinNo: string; pinBad: string } }) {
  const [message, setMessage] = useState<{ text: string; bad?: boolean }>();
  const [pending, start] = useTransition();
  const w = (lang === "hi" ? shopHi : shopEn).product;
  return (
    <form className="grid gap-2" action={(form) => start(async () => {
      const r = await checkPincode(String(form.get("pincode")));
      if (r.error !== undefined) setMessage({ text: t.pinBad, bad: true });
      else setMessage({ text: r.served ? w.pinOk(r.days!, r.fee ? money(r.fee) : w.free) : t.pinNo });
    })}>
      <label htmlFor="pin" className="font-semibold">{t.pincode}</label>
      <div className="flex max-w-xs gap-2">
        <input id="pin" name="pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} aria-describedby="pin-result" className="price min-h-12 w-full min-w-0 rounded-md border border-line-strong bg-white px-4" />
        <button disabled={pending} className="rounded-md border border-line-strong bg-white px-5 font-semibold hover:border-green">{t.check}</button>
      </div>
      <p id="pin-result" role="status" className={message?.bad ? "font-medium text-danger" : ""}>{message?.text}</p>
    </form>
  );
}
