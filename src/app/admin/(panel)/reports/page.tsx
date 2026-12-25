import type { Metadata } from "next";
import { z } from "zod";
import { first, PageHead, Table, Tabs, Td } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { REPORTS } from "@/lib/admin/reports";
import { requireStaff } from "@/lib/auth";
import { storeDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Reports" };
export default async function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  const staff = await requireStaff("owner", "pharmacist");
  const p = await searchParams;
  const allowed = Object.entries(REPORTS).filter(([, r]) => r.roles.includes(staff.role));
  const [name, def] = allowed.find(([k]) => k === first(p.report)) ?? allowed[0];
  const date = z.iso.date();
  const from = date.catch(storeDate(-30)).parse(first(p.from)), to = date.catch(storeDate()).parse(first(p.to));
  const report = await def.run(from, to);
  const input = "price min-h-11 rounded-md border border-line-strong bg-white px-3";
  return (
    <>
      <PageHead title="Reports" note={def.note}><a download className={buttonClass("secondary")} href={`/admin/export?report=${name}&from=${from}&to=${to}`}>Export CSV</a></PageHead>
      <Tabs label="Report" current={name} items={allowed.map(([key, r]) => ({ key, label: r.title, href: `/admin/reports?report=${key}` }))} />
      {def.dated && <form className="mb-5 flex flex-wrap items-end gap-3"><input type="hidden" name="report" value={name} /><label className="grid gap-1">From<input type="date" name="from" defaultValue={from} className={input} /></label><label className="grid gap-1">To<input type="date" name="to" defaultValue={to} className={input} /></label><button className={buttonClass("secondary", "min-h-11")}>Show</button></form>}
      <Table label={def.title} head={report.head} empty="Nothing in this period.">{report.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <Td key={j} className="whitespace-nowrap">{c}</Td>)}</tr>)}</Table>
    </>
  );
}
