"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { money } from "@/lib/format";

type Day = { day: string; sales: number; orders: number };
const short = (d: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(d));
const compact = (paise: number) => `₹${new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(paise / 100)}`;

export function SalesChart({ days }: { days: Day[] }) {
  return (
    <>
      <div className="h-64" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 256 }}>
          <BarChart data={days} margin={{ top: 8, right: 0, bottom: 0, left: 0 }} barCategoryGap={2} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="#D3EBDD" />
            <XAxis dataKey="day" tickFormatter={short} interval="preserveStartEnd" minTickGap={48} tickLine={false} axisLine={{ stroke: "#6B8F7E" }} tick={{ fill: "#426154", fontSize: 13 }} />
            <YAxis domain={[0, (max: number) => Math.max(max, 100_000)]} tickFormatter={compact} width={56} tickLine={false} axisLine={false} tick={{ fill: "#426154", fontSize: 13 }} />
            <Tooltip cursor={{ fill: "#D3EBDD", opacity: 0.5 }} content={({ active, payload }) => {
              const d = payload?.[0]?.payload as Day | undefined;
              return active && d ? <div className="price rounded-md border border-mist bg-white px-3 py-2 shadow-sm"><p className="text-sm text-ink-soft">{short(d.day)}</p><p className="font-semibold">{money(d.sales)}</p><p className="text-sm">{d.orders} {d.orders === 1 ? "order" : "orders"}</p></div> : null;
            }} />
            <Bar dataKey="sales" fill="#00824E" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-3"><summary className="min-h-11 cursor-pointer py-2 text-ink-soft">Show as a table</summary>
        <table className="price w-full max-w-md text-left"><thead><tr><th scope="col">Day</th><th scope="col">Sales</th><th scope="col">Orders</th></tr></thead><tbody>{days.toReversed().map((d) => <tr key={d.day}><td>{short(d.day)}</td><td>{money(d.sales)}</td><td>{d.orders}</td></tr>)}</tbody></table>
      </details>
    </>
  );
}
