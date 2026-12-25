"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminNav({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:grid lg:pb-0">
      {items.map(({ href, label }) => {
        const active = href === "/admin" ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}
            className="inline-flex min-h-11 items-center whitespace-nowrap rounded-md px-3 hover:bg-porcelain aria-[current]:bg-porcelain aria-[current]:font-semibold">
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
