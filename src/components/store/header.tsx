import { FileUp, ShoppingBasket, UserRound } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Wordmark } from "@/components/brand/logo";
import { getUser } from "@/lib/auth";
import { getCartCount } from "@/lib/cart";
import { localePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getCategories } from "@/lib/store-data";
import { themeOf } from "@/lib/themes";
import { LanguageSwitch } from "./language-switch";
import { SearchBox } from "./search-box";

const item = "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-2 font-semibold hover:bg-green-hover lg:px-3.5";

export async function Header({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);
  const categories = await getCategories();
  return (
    <header className="relative z-20 print:hidden">
      <div className="on-green bg-green text-white">
        <div className="shell flex flex-wrap items-center gap-x-3 pb-3 md:min-h-20 md:flex-nowrap md:pb-0 lg:gap-x-7">
          <Link href={localePath(lang, "/")} prefetch={false} className="flex py-3.5 md:py-2"><Wordmark invert /></Link>
          <div data-header-search className="order-last w-full text-ink md:order-none md:max-w-2xl md:flex-1"><SearchBox lang={lang} t={t.search} rx={t.product.rx} /></div>
          <nav aria-label={t.nav.menu} className="-mr-2 ml-auto flex items-center lg:gap-1">
            <Suspense fallback={<span className="min-h-11 min-w-14" />}><LanguageSwitch lang={lang} label={t.switchTo} /></Suspense>
            <Suspense fallback={<Account lang={lang} label={t.signIn} href="/login" />}><AccountEntry lang={lang} /></Suspense>
            <Suspense fallback={<Cart lang={lang} count={0} />}><CartEntry lang={lang} /></Suspense>
          </nav>
        </div>
      </div>
      <nav aria-label={t.list.category} className="border-b border-mist bg-white max-lg:hidden">
        <ul className="shell flex items-center gap-0.5 overflow-x-auto py-1.5 [scrollbar-width:none]">
          <li><Link href={localePath(lang, "/shop")} className="inline-flex min-h-11 items-center -ml-3 rounded-full px-3 font-semibold whitespace-nowrap hover:bg-green-tint">{t.list.all}</Link></li>
          {categories.map((c) => {
            const { icon: Icon, strong } = themeOf(c.slug);
            return <li key={c.id}><Link href={localePath(lang, `/category/${c.slug}`)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 whitespace-nowrap hover:bg-porcelain"><Icon className="size-5 xl:max-[1359px]:hidden" style={{ color: strong }} strokeWidth={2.2} aria-hidden="true" />{(lang === "hi" && c.name_hi) || c.name}</Link></li>;
          })}
          <li className="ml-auto max-xl:hidden"><Link href={localePath(lang, "/upload-prescription")} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-amber px-4 font-semibold whitespace-nowrap hover:bg-[#ffc548]"><FileUp className="size-5" aria-hidden="true" />{t.nav.upload}</Link></li>
        </ul>
      </nav>
    </header>
  );
}

async function AccountEntry({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);
  return (await getUser()) ? <Account lang={lang} label={t.accountLabel} href="/account" /> : <Account lang={lang} label={t.signIn} href="/login" />;
}
function Account({ lang, label, href }: { lang: Locale; label: string; href: string }) {
  return <Link href={localePath(lang, href)} className={item}><UserRound className="size-6" aria-hidden="true" /><span className="max-lg:sr-only">{label}</span></Link>;
}
async function CartEntry({ lang }: { lang: Locale }) {
  return <Cart lang={lang} count={await getCartCount()} />;
}
function Cart({ lang, count }: { lang: Locale; count: number }) {
  const t = getDictionary(lang).nav;
  return (
    <Link href={localePath(lang, "/cart")} className={`${item} relative`}>
      <ShoppingBasket className="size-6" aria-hidden="true" /><span className="max-lg:sr-only">{t.cart}</span>
      {count > 0 && <span className="price absolute top-0 right-0 grid min-w-6 place-items-center rounded-full bg-amber px-1.5 text-sm leading-6 font-bold text-ink lg:static"><span>{count}</span><span className="sr-only"> {t.items}</span></span>}
    </Link>
  );
}
