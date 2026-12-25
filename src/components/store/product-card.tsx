import Image from "next/image";
import Link from "next/link";
import type { Database } from "@/lib/database.types";
import { money } from "@/lib/format";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { imageUrl } from "@/lib/store-data";
import { softTint } from "@/lib/themes";
import { CardAdd } from "./card-add";
import { PackArt } from "./pack-art";
import { RxBadge } from "./rx-badge";

export type Hit = Database["public"]["Functions"]["search_products"]["Returns"][number];

export function ProductCard({ p, lang, t, heading: Heading = "h2", eager = false }: { eager?: boolean; p: Hit; lang: Locale; t: Dictionary; heading?: "h2" | "h3" }) {
  const off = Math.floor(((p.mrp - p.price) / p.mrp) * 100);
  const name = p.name.replace(/\s*\(Demo\)$/, "");
  const buyable = p.schedule !== "X" && p.available > 0;
  return (
    <li className="group relative flex flex-col overflow-hidden rounded-lg bg-white shadow-card transition-shadow duration-300 focus-within:shadow-lift hover:shadow-lift">
      <div className="relative aspect-square overflow-hidden" style={{ background: `radial-gradient(circle at 50% 42%, ${softTint(p.label_colour, 9)} 0 34%, ${softTint(p.label_colour, 26)} 100%)` }}>
        {p.image_path
          ? <Image src={imageUrl(p.image_path)} alt="" fill sizes="(min-width:1280px) 300px, (min-width:768px) 30vw, 46vw" className="object-contain p-4 transition-transform duration-500 group-hover:scale-105" />
          : <PackArt kind={p.pack_type_3d} colour={p.label_colour} name={p.name} form={p.form} eager={eager} className={`absolute! inset-[-7%] transition-transform duration-500 ease-out group-hover:scale-[1.07] group-hover:-rotate-3 ${buyable || p.schedule === "X" ? "" : "opacity-50"}`} />}
        <div className="absolute inset-x-2.5 top-2.5 flex flex-wrap items-start justify-between gap-1.5">
          <RxBadge compact schedule={p.schedule} t={t.product} />
          {off >= 5 && <span className="price ml-auto rounded-full bg-coral-ink px-2.5 py-1 text-sm leading-tight font-bold text-white">{off}% {t.product.off}</span>}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-3.5 sm:p-5">
        <p className="text-sm font-semibold text-green">{p.brand}{p.is_demo && <span className="font-normal text-ink-soft"> · Demo</span>}</p>
        <Heading className="mt-0.5 line-clamp-2 font-sans text-base leading-snug font-semibold tracking-normal sm:text-[1.0625rem]">
          {/* The whole card opens the product; the add button sits above this link. */}
          <Link href={localePath(lang, `/product/${p.slug}`)} className="after:absolute after:inset-0 after:rounded-lg">{name.startsWith(p.brand) ? name.slice(p.brand.length).trim() : name}</Link>
        </Heading>
        <p className="mt-1 text-sm text-ink-soft">{p.pack_size}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 pt-4">
          <p className="price leading-tight"><span className="text-xl font-bold">{money(p.price)}</span>{p.price < p.mrp && <span className="block text-sm text-ink-soft"><span className="sr-only">{t.product.mrp} </span><s>{money(p.mrp)}</s></span>}</p>
          {buyable ? <CardAdd productId={p.id} name={p.name} max={p.available} t={pickWords(t)} errors={t.errors} />
            : <p className="py-2 text-sm font-semibold text-ink-soft">{p.schedule === "X" ? t.product.visit : t.product.out}</p>}
        </div>
      </div>
    </li>
  );
}
/** Client components can't receive functions, so hand over only the plain strings they need. */
export const pickWords = ({ product: { add, adding, added, viewCart, qty, less, more, addShort } }: Dictionary) => ({ add, adding, added, viewCart, qty, less, more, addShort });
