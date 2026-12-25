import type { Metadata } from "next";
import { first, PageHead, SearchForm, Table, Td } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { formatDate, money } from "@/lib/format";
import { userClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Customers" };
export default async function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  await requireStaff("owner", "pharmacist", "staff");
  const q = first((await searchParams).q);
  const { data, error } = await (await userClient()).rpc("admin_customers", { p_q: q });
  if (error) throw error;
  return (
    <>
      <PageHead title="Customers" /><SearchForm label="Name, email or phone" value={q} />
      <Table label="Customers" head={["Name", "Email", "Phone", "Joined", "Orders", "Spent", "Last order"]} empty="No customers match.">
        {data.map((c) => <tr key={c.user_id}><Td className="font-semibold">{c.full_name ?? "Not given"}</Td><Td>{c.email}</Td><Td>{c.phone}</Td><Td className="whitespace-nowrap">{formatDate(c.joined)}</Td><Td>{c.orders}</Td><Td>{money(c.spent)}</Td><Td className="whitespace-nowrap">{c.last_order && formatDate(c.last_order)}</Td></tr>)}
      </Table>
    </>
  );
}
