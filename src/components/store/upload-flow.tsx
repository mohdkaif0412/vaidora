"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import type { ShopDictionary } from "@/lib/i18n/shop-en";
import { RxUploader } from "./rx-uploader";

export function UploadFlow({ t, url, anonKey, shopHref }: { t: ShopDictionary["upload"]; url: string; anonKey: string; shopHref: string }) {
  const [done, setDone] = useState(false);
  if (!done) return <RxUploader t={t} url={url} anonKey={anonKey} onDone={() => setDone(true)} />;
  return (
    <div role="status" className="grid content-start justify-items-start gap-4 self-start rounded-lg border border-mist bg-white p-6 sm:p-8">
      <h2 className="text-2xl">{t.done}</h2><p>{t.doneNote}</p>
      <Link href={shopHref} className={buttonClass()}>{t.shop}</Link>
      <Button variant="quiet" className="-ml-3" onClick={() => setDone(false)}>{t.another}</Button>
    </div>
  );
}
