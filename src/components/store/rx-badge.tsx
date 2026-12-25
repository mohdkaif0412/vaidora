import { ClipboardCheck, Store } from "lucide-react";
import type { ShopDictionary } from "@/lib/i18n/shop-en";

export function RxBadge({ schedule, t, compact = false }: { schedule: string; t: ShopDictionary["product"]; compact?: boolean }) {
  if (schedule === "OTC") return null;
  const Icon = schedule === "X" ? Store : ClipboardCheck;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-2.5 py-1 text-sm leading-tight font-semibold text-white">
      <Icon className="size-4" aria-hidden="true" /><span className={compact ? "max-sm:sr-only" : ""}>{schedule === "X" ? t.visit : t.rx}</span>{compact && <span aria-hidden="true" className="sm:hidden">{schedule === "X" ? "X" : "Rx"}</span>}
    </span>
  );
}
