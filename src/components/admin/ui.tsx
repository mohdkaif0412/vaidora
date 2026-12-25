import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export function PageHead({ title, note, children }: { title: string; note?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-2xl">{title}</h1>{note && <p className="mt-1.5 max-w-prose text-ink-soft">{note}</p>}</div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}
export const Panel = ({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) => (
  <section className={`rounded-lg border border-mist bg-white p-5 sm:p-6 ${className}`}>{title && <h2 className="mb-4 text-lg">{title}</h2>}{children}</section>
);
export function Table({ head, children, empty, label }: { head: string[]; children: React.ReactNode[]; empty: string; label: string }) {
  if (!children.length) return <p className="rounded-lg border border-mist bg-white p-6 text-ink-soft">{empty}</p>;
  return (
    <div className="overflow-x-auto rounded-lg border border-mist bg-white" role="region" aria-label={label} tabIndex={0}>
      <table className="price w-full text-left">
        <thead className="border-b border-mist text-sm text-ink-soft"><tr>{head.map((h, i) => <th key={h || i} scope="col" className="px-4 py-3 font-semibold whitespace-nowrap">{h || <span className="sr-only">Actions</span>}</th>)}</tr></thead>
        <tbody className="divide-y divide-mist">{children}</tbody>
      </table>
    </div>
  );
}
export const Td = ({ children, className = "" }: { children?: React.ReactNode; className?: string }) => <td className={`px-4 py-3 align-top ${className}`}>{children}</td>;
const tones = { plain: "bg-mist text-ink", warn: "bg-amber-tint text-amber-ink", bad: "bg-danger-tint text-danger" };
export const Tag = ({ tone = "plain", children }: { tone?: keyof typeof tones; children: React.ReactNode }) => <span className={`inline-block rounded-sm px-2 py-0.5 text-sm font-medium whitespace-nowrap ${tones[tone]}`}>{children}</span>;
export const Tabs = ({ items, current, label }: { items: { href: string; label: string; key: string }[]; current: string; label: string }) => (
  <nav aria-label={label} className="mb-5 flex flex-wrap gap-2">{items.map((i) => <Link key={i.key} href={i.href} aria-current={i.key === current ? "page" : undefined} className="inline-flex min-h-10 items-center rounded-md border border-mist bg-white px-3 hover:border-line-strong aria-[current]:border-green aria-[current]:font-semibold">{i.label}</Link>)}</nav>
);
export const SearchForm = ({ value, label, hidden }: { value?: string; label: string; hidden?: Record<string, string> }) => (
  <form className="mb-5 flex max-w-md gap-2">{Object.entries(hidden ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
    <input type="search" name="q" defaultValue={value} aria-label={label} placeholder={label} className="min-h-11 w-full rounded-md border border-line-strong bg-white px-4" /><button className={buttonClass("secondary", "min-h-11")}>Search</button></form>
);
export const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
