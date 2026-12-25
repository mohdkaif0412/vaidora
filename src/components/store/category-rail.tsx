import { LayoutGrid } from "lucide-react";
import Link from "next/link";
import { localePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getCategories } from "@/lib/store-data";
import { themeOf } from "@/lib/themes";

/** Colourful shelf tiles. In search results they narrow the search instead of leaving it. */
export async function CategoryRail({ lang, current, q }: { lang: Locale; current?: string; q?: string }) {
  const t = getDictionary(lang).list;
  const categories = await getCategories();
  const href = (slug?: string) => localePath(lang, q ? `/search?${new URLSearchParams({ q, ...(slug && { category: slug }) })}` : slug ? `/category/${slug}` : "/shop");
  const tile = "flex w-27 shrink-0 snap-start flex-col items-center gap-2.5 rounded-lg px-2 pt-4 pb-3 text-center text-sm leading-tight font-semibold transition-transform hover:-translate-y-1 aria-[current]:ring-3 aria-[current]:ring-ink sm:w-32";
  return (
    <nav aria-label={t.category} className="-mx-5 overflow-x-auto px-5 py-2 [scrollbar-width:none] sm:mx-0 sm:px-1">
      <ul className="flex snap-x gap-3">
        <li><Link href={href()} aria-current={current ? undefined : "true"} className={`${tile} h-full bg-white shadow-card`}><span className="grid size-13 place-items-center rounded-full bg-ink text-white"><LayoutGrid className="size-6" aria-hidden="true" /></span>{t.all}</Link></li>
        {categories.map((c) => {
          const { icon: Icon, tint, strong } = themeOf(c.slug);
          return <li key={c.id}><Link href={href(c.slug)} aria-current={current === c.slug ? "true" : undefined} className={`${tile} h-full`} style={{ background: tint }}><span className="grid size-13 place-items-center rounded-full text-ink" style={{ background: strong }}><Icon className="size-6" strokeWidth={2.2} aria-hidden="true" /></span>{(lang === "hi" && c.name_hi) || c.name}</Link></li>;
        })}
      </ul>
    </nav>
  );
}
