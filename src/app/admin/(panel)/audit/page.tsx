import type { Metadata } from "next";
import { first, PageHead, Table, Tabs, Td } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { userClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/database.types";

export const metadata: Metadata = { title: "Audit log" };
const VIEWS = [["", "Everything"], ["products", "Prices and products"], ["batches", "Stock"], ["prescriptions", "Prescriptions"], ["prescription_approvals", "Approvals"], ["staff_members", "Staff"]];
const flat = (j: Json | null) => (j && typeof j === "object" && !Array.isArray(j) ? j : {});

export default async function AuditPage({ searchParams }: PageProps<"/admin/audit">) {
  await requireStaff("owner");
  const p = await searchParams;
  const view = VIEWS.find(([v]) => v === first(p.view))?.[0] ?? "";
  const before = Number(first(p.before)) || null;
  const db = await userClient();
  let q = db.from("audit_log").select("*").order("id", { ascending: false }).limit(51);
  if (view) q = q.eq("entity", view);
  if (before) q = q.lt("id", before);
  const [log, staff] = await Promise.all([q, db.from("staff_members").select("user_id, display_name")]);
  if (log.error) throw log.error;
  const names = new Map(staff.data?.map((s) => [s.user_id, s.display_name]));
  const rows = log.data.slice(0, 50);
  return (
    <>
      <PageHead title="Audit log" note="Entries can't be edited or deleted." />
      <Tabs label="Show" current={view} items={VIEWS.map(([key, label]) => ({ key, label, href: key ? `/admin/audit?view=${key}` : "/admin/audit" }))} />
      <Table label="Audit log" head={["When", "Who", "What", "Changes"]} empty="No entries.">
        {rows.map((r) => {
          const a = flat(r.after), b = flat(r.before);
          return <tr key={r.id}><Td className="whitespace-nowrap">{formatDate(r.created_at, "en", true)}</Td><Td>{r.actor ? names.get(r.actor) ?? "Customer" : "System"}</Td><Td>{r.entity.replaceAll("_", " ")}, {r.action}<br /><span className="text-sm text-ink-soft">{r.entity_id.slice(0, 8)}</span></Td>
            <Td className="max-w-xl min-w-72 text-sm break-words">{r.action === "update" ? Object.keys(a).map((k) => <p key={k}><strong>{k}</strong>: {String(b[k] ?? "empty")} → {String(a[k] ?? "empty")}</p>) : String(a.name ?? b.name ?? a.batch_no ?? a.display_name ?? a.code ?? "")}</Td></tr>;
        })}
      </Table>
      {log.data.length > 50 && <a className="mt-4 inline-block underline underline-offset-4" href={`/admin/audit?view=${view}&before=${rows.at(-1)!.id}`}>Older entries</a>}
    </>
  );
}
