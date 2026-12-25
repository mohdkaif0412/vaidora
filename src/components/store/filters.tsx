"use client";

import { Check, ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, use, useOptimistic, useRef, useTransition } from "react";
import { buttonClass } from "@/components/ui/button";

type Words = Record<"filters" | "brand" | "form" | "price" | "min" | "max" | "inStock" | "clear" | "sort" | "apply" | "show" | "remove" | "close", string> & { sorts: Record<string, string> };
type Option = { value: string; label: string };
type Api = { params: URLSearchParams; pending: boolean; edit: (f: (p: URLSearchParams) => void) => void; t: Words; brands: Option[]; forms: Option[] };
const Ctx = createContext<Api | null>(null);
const useFilters = () => use(Ctx)!;
const KEYS = ["brand", "form", "min", "max", "stock"];
const BANDS: [string, string, string][] = [["", "100", "Under ₹100"], ["100", "300", "₹100 – ₹300"], ["300", "1000", "₹300 – ₹1,000"], ["1000", "", "₹1,000+"]];

/** Filters live in the web address, so results can be shared and the back button works. Every choice applies at once. */
export function FilterProvider({ t, brands, forms, children }: { t: Words; brands: Option[]; forms: Option[]; children: React.ReactNode }) {
  const router = useRouter(), path = usePathname(), current = useSearchParams().toString();
  const [pending, start] = useTransition();
  const [shown, setShown] = useOptimistic(current);
  const params = new URLSearchParams(shown);
  const edit: Api["edit"] = (f) => {
    const next = new URLSearchParams(shown);
    f(next);
    next.delete("page");
    start(() => { setShown(next.toString()); router.push(next.size ? `${path}?${next}` : path, { scroll: false }); });
  };
  return <Ctx value={{ params, pending, edit, t, brands, forms }}>{children}</Ctx>;
}

const toggle = (p: URLSearchParams, key: string, value: string) => {
  const all = p.getAll(key), next = all.includes(value) ? all.filter((v) => v !== value) : [...all, value];
  p.delete(key);
  next.forEach((v) => p.append(key, v));
};

function Fields({ id }: { id: string }) {
  const { params, edit, t, brands, forms } = useFilters();
  const min = params.get("min") ?? "", max = params.get("max") ?? "";
  return (
    <div className="divide-y divide-mist">
      <label className="flex min-h-14 cursor-pointer items-center justify-between gap-4 py-3 font-semibold">{t.inStock}
        <input type="checkbox" role="switch" checked={params.get("stock") === "1"} onChange={() => edit((p) => (p.get("stock") ? p.delete("stock") : p.set("stock", "1")))} className="peer sr-only" />
        <span aria-hidden="true" className="relative h-7 w-12 shrink-0 rounded-full bg-line-strong transition-colors peer-checked:bg-green peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-coral after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5" />
      </label>
      <Group title={t.price}>
        <div className="grid grid-cols-2 gap-2">
          {BANDS.map(([a, b, label]) => {
            const on = min === a && max === b;
            return <button key={label} type="button" aria-pressed={on} onClick={() => edit((p) => { p.delete("min"); p.delete("max"); if (!on) { if (a) p.set("min", a); if (b) p.set("max", b); } })} className="price min-h-11 rounded-md border-2 border-mist px-1 text-sm font-semibold hover:border-green aria-pressed:border-green aria-pressed:bg-green aria-pressed:text-white">{label}</button>;
          })}
        </div>
        <form key={`${min}-${max}`} className="mt-3 flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); edit((p) => { for (const k of ["min", "max"]) { const v = String(f.get(k)).trim(); if (v) p.set(k, v); else p.delete(k); } }); }}>
          {(["min", "max"] as const).map((k) => <input key={k} name={k} type="number" min="0" inputMode="numeric" placeholder={t[k]} aria-label={`${t.price} ${t[k]}`} defaultValue={k === "min" ? min : max} className="price min-h-11 w-full min-w-0 rounded-md border border-line-strong bg-white px-3" />)}
          <button aria-label={`${t.apply}: ${t.price}`} className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-white"><Check className="size-5" aria-hidden="true" /></button>
        </form>
      </Group>
      <Group title={t.brand}>
        {brands.map((b) => {
          const on = params.getAll("brand").includes(b.value);
          return (
            <label key={b.value} className="flex min-h-10 cursor-pointer items-center gap-3">
              <input type="checkbox" name={`${id}-brand`} checked={on} onChange={() => edit((p) => toggle(p, "brand", b.value))} className="peer sr-only" />
              <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-sm border-2 border-line-strong text-transparent peer-checked:border-green peer-checked:bg-green peer-checked:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-coral"><Check className="size-4" strokeWidth={3.5} /></span>{b.label}
            </label>
          );
        })}
      </Group>
      <Group title={t.form}>
        <div className="flex flex-wrap gap-2">
          {forms.map((f) => <button key={f.value} type="button" aria-pressed={params.getAll("form").includes(f.value)} onClick={() => edit((p) => toggle(p, "form", f.value))} className="min-h-10 rounded-full bg-porcelain px-4 text-sm font-semibold hover:bg-green-tint aria-pressed:bg-green aria-pressed:text-white">{f.label}</button>)}
        </div>
      </Group>
    </div>
  );
}
const Group = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <details open className="group/f py-4"><summary className="flex min-h-9 cursor-pointer list-none items-center justify-between font-semibold">{title}<ChevronDown className="size-5 transition-transform group-open/f:rotate-180" aria-hidden="true" /></summary><div className="pt-3">{children}</div></details>
);
const countOf = (p: URLSearchParams) => p.getAll("brand").length + p.getAll("form").length + Number(p.has("min") || p.has("max")) + Number(p.has("stock"));

export function FilterSidebar() {
  const { t } = useFilters();
  return <aside aria-label={t.filters} className="sticky top-6 hidden max-h-[calc(100dvh-3rem)] self-start overflow-y-auto rounded-lg bg-white px-6 py-3 shadow-card lg:block"><Fields id="side" /></aside>;
}

export function Toolbar({ summary }: { summary: React.ReactNode }) {
  const { params, edit, t, brands, forms, pending } = useFilters();
  const sheet = useRef<HTMLDialogElement>(null);
  const n = countOf(params);
  const label = (list: Option[], v: string) => list.find((o) => o.value === v)?.label ?? v;
  const min = params.get("min"), max = params.get("max");
  const chips: [string, (p: URLSearchParams) => void][] = [
    ...params.getAll("brand").map((v): [string, (p: URLSearchParams) => void] => [label(brands, v), (p) => toggle(p, "brand", v)]),
    ...params.getAll("form").map((v): [string, (p: URLSearchParams) => void] => [label(forms, v), (p) => toggle(p, "form", v)]),
    ...(min || max ? [[min && max ? `₹${min} – ₹${max}` : min ? `₹${min}+` : `Under ₹${max}`, (p) => { p.delete("min"); p.delete("max"); }] as [string, (p: URLSearchParams) => void]] : []),
    ...(params.get("stock") ? [[t.inStock, (p) => p.delete("stock")] as [string, (p: URLSearchParams) => void]] : []),
  ];
  const clear = () => edit((p) => KEYS.forEach((k) => p.delete(k)));
  return (
    <div className="mb-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="status" className="max-lg:order-3 max-lg:w-full">{summary}</div>
        <button type="button" onClick={() => sheet.current?.showModal()} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-ink px-5 font-semibold text-white lg:hidden"><SlidersHorizontal className="size-5" aria-hidden="true" />{t.filters}{n > 0 && <span className="price grid min-w-6 place-items-center rounded-full bg-amber px-1 text-sm leading-6 text-ink">{n}</span>}</button>
        <label className="relative flex items-center"><span className="sr-only">{t.sort}</span>
          <select value={params.get("sort") ?? "relevance"} onChange={(e) => { const v = e.target.value; edit((p) => (v === "relevance" ? p.delete("sort") : p.set("sort", v))); }} className="min-h-12 appearance-none rounded-full border-2 border-mist bg-white py-2 pr-11 pl-5 font-semibold hover:border-green">{Object.entries(t.sorts).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <ChevronDown className="pointer-events-none absolute right-4 size-5" aria-hidden="true" />
        </label>
      </div>
      {chips.length > 0 && (
        <ul className="mt-4 flex flex-wrap items-center gap-2">
          {chips.map(([text, remove]) => <li key={text}><button type="button" onClick={() => edit(remove)} aria-label={`${t.remove}: ${text}`} className="price inline-flex min-h-10 items-center gap-2 rounded-full bg-amber-tint pr-3 pl-4 font-semibold hover:bg-amber">{text}<X className="size-4" strokeWidth={2.6} aria-hidden="true" /></button></li>)}
          <li><button type="button" onClick={clear} className="min-h-10 px-3 font-semibold underline decoration-coral decoration-2 underline-offset-4">{t.clear}</button></li>
        </ul>
      )}
      <dialog ref={sheet} aria-label={t.filters} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }} className="mt-auto mb-0 max-h-[88dvh] w-full max-w-none rounded-t-lg bg-white p-0 text-ink backdrop:bg-ink/55 lg:hidden">
        <div className="flex max-h-[88dvh] flex-col">
          <div className="flex items-center justify-between border-b border-mist px-5 py-3"><h2 className="text-xl">{t.filters}</h2><button type="button" aria-label={t.close} onClick={() => sheet.current?.close()} className="grid size-11 place-items-center rounded-full bg-porcelain"><X className="size-5" aria-hidden="true" /></button></div>
          <div className="overflow-y-auto px-5"><Fields id="sheet" /></div>
          <div className="flex gap-3 border-t border-mist p-4"><button type="button" onClick={clear} className={buttonClass("secondary", "flex-1")}>{t.clear}</button><button type="button" onClick={() => sheet.current?.close()} className={buttonClass("primary", "flex-1")}>{pending ? "…" : t.show}</button></div>
        </div>
      </dialog>
    </div>
  );
}
/** Fades the old results while new ones are on the way. */
export function Results({ children }: { children: React.ReactNode }) {
  const { pending } = useFilters();
  return <div data-list aria-busy={pending} className={`transition-opacity ${pending ? "opacity-45" : ""}`}>{children}</div>;
}
