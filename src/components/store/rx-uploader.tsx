"use client";

import { createClient } from "@supabase/supabase-js";
import { FileText, FileUp } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { ShopDictionary } from "@/lib/i18n/shop-en";
import { finishUpload, startUpload } from "@/lib/prescription-actions";
import { RX_MAX_BYTES, RX_TYPES } from "@/lib/schemas";

export type UploadWords = Omit<ShopDictionary["upload"], "title" | "lead" | "tips" | "tipList" | "doneNote" | "another" | "shop" | "done">;
type Props = { t: UploadWords; url: string; anonKey: string; orderId?: string; onDone: (id: string) => void };

export function RxUploader({ t, url, anonKey, orderId, onDone }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const choose = (f?: File) => {
    if (!f) return;
    const problem = !(RX_TYPES as readonly string[]).includes(f.type) ? "type" : f.size > RX_MAX_BYTES ? "size" : f.size === 0 ? "empty" : null;
    setError(problem ? t.errors[problem] : undefined);
    setFile(problem ? undefined : f);
    setPreview(problem || f.type === "application/pdf" ? undefined : URL.createObjectURL(f));
  };
  const send = async () => {
    if (!file) return;
    setBusy(true);
    setError(undefined);
    try {
      const start = await startUpload(file.type, file.size);
      if (start.error !== undefined) return setError(t.errors[start.error] ?? t.errors.failed);
      const storage = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } }).storage;
      const up = await storage.from("prescriptions").uploadToSignedUrl(start.path, start.token, file, { contentType: file.type });
      if (up.error) return setError(t.errors.failed);
      const done = await finishUpload(start.path, orderId);
      if (done.error !== undefined) return setError(t.errors[done.error] ?? t.errors.failed);
      setFile(undefined);
      setPreview(undefined);
      onDone(done.id);
    } catch {
      setError(t.errors.failed);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="grid gap-4">
      <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); choose(e.dataTransfer.files[0]); }}
        className={`grid justify-items-center gap-3 rounded-lg border-2 border-dashed p-6 text-center ${over ? "border-green bg-green-tint" : "border-line-strong bg-porcelain"}`}>
        {preview ? <Image src={preview} alt={t.preview} width={400} height={400} unoptimized className="max-h-80 w-auto rounded-md object-contain" />
          : file ? <p className="flex items-center gap-2 font-semibold break-all"><FileText className="size-6 shrink-0 text-coral" aria-hidden="true" />{file.name}</p>
          : <span className="grid size-16 place-items-center rounded-full bg-amber"><FileUp className="size-8" strokeWidth={1.9} aria-hidden="true" /></span>}
        <input ref={input} type="file" accept={RX_TYPES.join(",")} className="sr-only" tabIndex={-1} aria-label={t.pick} onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ""; }} />
        <Button variant="secondary" disabled={busy} onClick={() => input.current?.click()}>{file ? t.replace : t.pick}</Button>
        <p className="text-sm text-ink-soft">{t.rules}</p>
      </div>
      <p role="alert" className="font-medium text-danger empty:hidden">{error}</p>
      {file && <Button onClick={send} disabled={busy}>{busy ? t.sending : t.send}</Button>}
    </div>
  );
}
