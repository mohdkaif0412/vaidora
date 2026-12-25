import Link from "next/link";
import { env } from "@/lib/env";
import { localePath, type Locale } from "@/lib/i18n/config";
import { JsonLd } from "./json-ld";

export function Breadcrumbs({ lang, items }: { lang: Locale; items: { name: string; path: string }[] }) {
  const all = [{ name: "Velmeda", path: "/" }, ...items];
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap gap-x-2 text-sm text-ink-soft">
        {all.map((it, i) => (
          <li key={it.path} className="flex gap-2">
            {i > 0 && <span aria-hidden="true">/</span>}
            {i === all.length - 1 ? <span aria-current="page">{it.name}</span> : <Link className="underline-offset-4 hover:underline" href={localePath(lang, it.path)}>{it.name}</Link>}
          </li>
        ))}
      </ol>
      <JsonLd data={{ "@type": "BreadcrumbList", itemListElement: all.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: `${env.NEXT_PUBLIC_SITE_URL}${localePath(lang, it.path)}` })) }} />
    </nav>
  );
}
