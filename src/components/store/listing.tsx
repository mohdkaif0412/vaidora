import Link from "next/link";
import { z } from "zod";
import { buttonClass } from "@/components/ui/button";
import { localePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getFacets } from "@/lib/store-data";
import { publicClient } from "@/lib/supabase/server";
import { ProductCard } from "./product-card";
import { CategoryRail } from "./category-rail";
import { FilterProvider, FilterSidebar, Results, Toolbar } from "./filters";

const PER_PAGE = 24;
const one = z.preprocess((v) => (Array.isArray(v) ? v[0] : v), z.string().trim().max(80).optional().catch(undefined));
const many = z.preprocess((v) => (v === undefined ? undefined : Array.isArray(v) ? v : [v]), z.array(z.string().max(60)).max(30).optional().catch(undefined));
const amount = z.preprocess((v) => (v === "" || v === undefined ? undefined : Number(v)), z.number().min(0).max(1_000_000).optional().catch(undefined));
const schema = z.object({ q: one, category: one, brand: many, form: many, min: amount, max: amount, stock: one, sort: z.enum(["relevance", "price-asc", "price-desc", "name"]).catch("relevance"), page: z.coerce.number().int().min(1).max(200).catch(1) });
export type RawParams = Record<string, string | string[] | undefined>;

export async function Listing({ lang, searchParams, path, category }: { lang: Locale; searchParams: Promise<RawParams>; path: string; category?: string }) {
  const t = getDictionary(lang);
  const f = schema.parse(await searchParams);
  const cat = category ?? (f.category || undefined);
  const [{ data, error }, facets] = await Promise.all([
    publicClient().rpc("search_products", {
      p_q: f.q, p_category: cat, p_brands: f.brand, p_forms: f.form, p_sort: f.sort, p_in_stock: f.stock === "1",
      p_min: f.min === undefined ? undefined : Math.round(f.min * 100), p_max: f.max === undefined ? undefined : Math.round(f.max * 100),
      p_limit: PER_PAGE, p_offset: (f.page - 1) * PER_PAGE,
    }),
    getFacets(),
  ]);
  if (error) throw error;
  const total = Number(data[0]?.total ?? 0);
  const pages = Math.ceil(total / PER_PAGE);
  const href = (page: number) => {
    const s = new URLSearchParams();
    if (f.q) s.set("q", f.q);
    if (!category && f.category) s.set("category", f.category);
    f.brand?.forEach((b) => s.append("brand", b));
    f.form?.forEach((b) => s.append("form", b));
    if (f.min !== undefined) s.set("min", String(f.min));
    if (f.max !== undefined) s.set("max", String(f.max));
    if (f.stock) s.set("stock", f.stock);
    if (f.sort !== "relevance") s.set("sort", f.sort);
    if (page > 1) s.set("page", String(page));
    return `${localePath(lang, path)}${s.size ? `?${s}` : ""}`;
  };
  const { count, empty, emptyTitle, prev, next, page, ...l } = t.list;
  return (
    <>
      <CategoryRail lang={lang} current={cat} q={f.q} />
      <FilterProvider t={{ ...l, show: t.list.show, remove: t.cart.remove }} brands={facets.brands.map((b) => ({ value: b.slug, label: b.name }))} forms={facets.forms.map((v) => ({ value: v, label: t.forms[v] ?? v }))}>
        <div className="mt-7 grid gap-x-8 lg:grid-cols-[272px_minmax(0,1fr)]">
          <FilterSidebar />
          <div>
            <Toolbar summary={<p className="text-lg"><strong className="price">{count(total)}</strong>{f.q && <> {lang === "en" && "for "}<strong>“{f.q}”</strong></>}</p>} />
            <Results>
              {data.length ? (
                <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">{data.map((p, i) => <ProductCard key={p.id} eager={i < 3} p={p} lang={lang} t={t} />)}</ul>
              ) : (
                <div className="rounded-lg bg-amber-tint px-6 py-14 sm:px-10"><h2 className="text-2xl">{emptyTitle}</h2><p className="mt-2 text-lg">{empty}</p></div>
              )}
            </Results>
            {pages > 1 && (
              <nav aria-label={page} className="mt-10 flex items-center justify-between">
                {f.page > 1 ? <Link className={buttonClass("secondary")} href={href(f.page - 1)}>{prev}</Link> : <span />}
                <span className="price font-semibold">{page} {f.page} / {pages}</span>
                {f.page < pages ? <Link className={buttonClass("secondary")} href={href(f.page + 1)}>{next}</Link> : <span />}
              </nav>
            )}
          </div>
        </div>
      </FilterProvider>
    </>
  );
}

export function ListingSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="h-36 rounded-lg bg-mist/50" />
      <div className="mt-7 grid gap-8 lg:grid-cols-[272px_1fr]"><div className="h-12 rounded-lg bg-mist/50 lg:h-140" /><div className="mt-14 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-90 rounded-lg bg-mist/50" />)}</div></div>
    </div>
  );
}
