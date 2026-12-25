import type { NextRequest } from "next/server";
import { z } from "zod";
import { productCsv, REPORTS, toCsv } from "@/lib/admin/reports";
import { requireStaff } from "@/lib/auth";
import { storeDate } from "@/lib/dates";

export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const name = p.get("report") ?? "";
  const def = Object.hasOwn(REPORTS, name) ? REPORTS[name] : null;
  if (name === "products") await requireStaff("owner", "pharmacist", "staff");
  else if (def) await requireStaff(...def.roles);
  else return new Response("Not found", { status: 404 });
  const date = z.iso.date();
  const report = def ? await def.run(date.catch(storeDate(-30)).parse(p.get("from")), date.catch(storeDate()).parse(p.get("to"))) : await productCsv();
  return new Response(toCsv(report), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="vaidora-${name}-${storeDate()}.csv"`, "Cache-Control": "private, no-store" } });
}
