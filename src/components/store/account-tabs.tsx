"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { stripLocale } from "@/lib/i18n/config";

export function AccountTabs({ tabs, label }: { tabs: { href: string; label: string }[]; label: string }) {
  const path = stripLocale(usePathname());
  return (
    <nav aria-label={label} className="-mx-5 flex max-w-[100vw] gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:mx-0 sm:px-1">
      {tabs.map((t) => {
        const target = stripLocale(t.href);
        const on = target === "/account" ? path === target || path.startsWith("/account/orders") : path.startsWith(target);
        return <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} className="inline-flex min-h-11 items-center rounded-full bg-white px-5 font-semibold whitespace-nowrap shadow-card hover:bg-green-tint aria-[current]:bg-ink aria-[current]:text-white">{t.label}</Link>;
      })}
    </nav>
  );
}
