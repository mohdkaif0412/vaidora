"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { money } from "@/lib/format";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { ShopDictionary } from "@/lib/i18n/shop-en";

type Item = { slug: string; name: string; composition: string | null; pack_size: string; schedule: string; price: number };

/** A real GET form that works without JavaScript, with suggestions layered on top. */
export function SearchBox({ lang, t, rx, large = false }: { lang: Locale; t: ShopDictionary["search"]; rx: string; large?: boolean }) {
  const id = useId();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Item[] | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/suggest?q=${encodeURIComponent(term)}`, { signal: abort.signal });
        if (res.ok) { setItems(await res.json()); setActive(-1); }
      } catch { /* offline or superseded: the form still works */ }
    }, 160);
    return () => { clearTimeout(timer); abort.abort(); };
  }, [q]);

  const show = open && q.trim().length >= 2 && items !== null;
  const go = (slug: string) => { setOpen(false); router.push(localePath(lang, `/product/${slug}`)); };
  return (
    <form role="search" action={localePath(lang, "/search")} className="relative w-full"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <div className={`flex items-center rounded-full bg-white transition-shadow focus-within:ring-3 ${large ? "min-h-16 pr-2 pl-6 shadow-card ring-green" : "min-h-13 pr-1.5 pl-5 ring-amber"}`}>
        <Search className="size-5 shrink-0 text-ink-soft" aria-hidden="true" />
        <input name="q" type="search" value={q} aria-label={t.label} placeholder={t.placeholder} autoComplete="off" enterKeyHint="search" maxLength={80}
          role="combobox" aria-expanded={show} aria-controls={id} aria-autocomplete="list" aria-activedescendant={show && active >= 0 ? `${id}-${active}` : undefined}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (!show || !items) return;
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
            if (e.key === "Escape") { e.preventDefault(); setOpen(false); }
            if (e.key === "Enter" && active >= 0) { e.preventDefault(); go(items[active].slug); }
          }}
          className="min-w-0 flex-1 self-stretch bg-transparent px-3 text-base text-ellipsis outline-none placeholder:text-ink-soft [&::-webkit-search-cancel-button]:hidden" />
        <button className={`shrink-0 rounded-full font-bold transition-colors ${large ? "min-h-12 bg-green px-5 text-white hover:bg-green-hover sm:px-8" : "min-h-10 bg-amber px-5 text-ink hover:bg-[#ffc548]"}`}>{t.submit}</button>
      </div>
      <ul id={id} role="listbox" aria-label={t.label} hidden={!show} className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-lg border border-mist bg-white py-2 shadow-[0_18px_40px_-20px_rgb(18_54_46/0.35)]">
        {items?.map((it, i) => (
          <li key={it.slug} id={`${id}-${i}`} role="option" aria-selected={i === active} onMouseDown={(e) => e.preventDefault()} onClick={() => go(it.slug)}
            className="flex cursor-pointer items-baseline justify-between gap-4 px-5 py-2.5 hover:bg-porcelain aria-selected:bg-porcelain">
            <span className="min-w-0">
              <span className="block truncate font-medium">{it.name}</span>
              <span className="block truncate text-sm text-ink-soft">{it.schedule !== "OTC" && <strong className="text-amber-ink">{rx}. </strong>}{it.composition ?? it.pack_size}</span>
            </span>
            <span className="price shrink-0">{money(it.price)}</span>
          </li>
        ))}
      </ul>
      <p role="status" className={show && items.length === 0 ? "absolute inset-x-0 top-full z-30 mt-2 rounded-md border border-mist bg-white px-5 py-3 text-ink-soft" : "sr-only"}>{show && items.length === 0 ? t.none : ""}</p>
    </form>
  );
}
