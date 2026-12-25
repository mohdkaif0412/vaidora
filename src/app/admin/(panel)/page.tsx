import Link from "next/link";
import { z } from "zod";
import { SalesChart } from "@/components/admin/sales-chart";
import { PageHead, Panel } from "@/components/admin/ui";
import { ROLE_LABEL, requireStaff } from "@/lib/auth";
import { money } from "@/lib/format";
import { userClient } from "@/lib/supabase/server";
import { OrdersTable } from "./orders/table";

const shape = z.object({
  sales_today: z.number(), orders_today: z.number(), open_orders: z.number(), pending_rx: z.number(), refunds_due: z.number(), low_stock: z.number(), expired: z.number(),
  expiring: z.object({ "30": z.number(), "60": z.number(), "90": z.number() }), days: z.array(z.object({ day: z.string(), sales: z.number(), orders: z.number() })), top: z.array(z.object({ name: z.string(), qty: z.number(), sales: z.number() })),
});

export default async function OverviewPage() {
  const staff = await requireStaff();
  const head = <PageHead title="Overview" note={`${staff.display_name}, ${ROLE_LABEL[staff.role]}`} />;
  if (staff.role === "delivery") return <>{head}<h2 className="mb-4 text-lg">Your deliveries</h2><OrdersTable /></>;
  const { data, error } = await (await userClient()).rpc("admin_dashboard");
  if (error) throw error;
  const d = shape.parse(data);
  const clinical = staff.role !== "staff";
  const work = [
    ...(clinical ? [["Prescriptions to check", d.pending_rx, "/admin/prescriptions"] as const] : []), ["Open orders", d.open_orders, "/admin/orders"] as const, ["Low stock", d.low_stock, "/admin/inventory?view=low"] as const,
    ["Expire within 30 days", d.expiring["30"], "/admin/inventory?view=30"] as const, ["Within 60 days", d.expiring["60"], "/admin/inventory?view=60"] as const, ["Within 90 days", d.expiring["90"], "/admin/inventory?view=90"] as const,
    ["Expired, blocked from sale", d.expired, "/admin/inventory?view=expired"] as const, ["Refunds to make", d.refunds_due, "/admin/orders?status=refund_due"] as const,
  ];
  return (
    <>
      {head}
      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <Panel>
          <div className="mb-5 flex flex-wrap gap-x-12 gap-y-4">
            <div><p className="text-ink-soft">Sales today</p><p className="font-display text-3xl font-semibold">{money(d.sales_today)}</p></div>
            <div><p className="text-ink-soft">Orders today</p><p className="font-display text-3xl font-semibold">{d.orders_today}</p></div>
          </div>
          <h2 className="mb-3 text-lg">Sales, last 30 days</h2><SalesChart days={d.days} />
        </Panel>
        <Panel title="Needs attention">
          <ul className="divide-y divide-mist">{work.map(([label, n, href]) => <li key={label}><Link href={href} className="flex min-h-12 items-center justify-between gap-4 underline-offset-4 hover:underline"><span className={n ? "" : "text-ink-soft"}>{label}</span><span className={`price text-lg ${n ? "font-semibold" : "text-ink-soft"}`}>{n}</span></Link></li>)}</ul>
        </Panel>
      </div>
      <Panel title="Top products, last 30 days" className="mt-6">
        {d.top.length ? <ol className="price divide-y divide-mist">{d.top.map((t) => <li key={t.name} className="flex justify-between gap-6 py-3"><span>{t.name}</span><span className="shrink-0"><span className="text-ink-soft">{t.qty} sold</span> <strong className="ml-3">{money(t.sales)}</strong></span></li>)}</ol> : <p className="text-ink-soft">No sales in the last 30 days.</p>}
      </Panel>
    </>
  );
}
