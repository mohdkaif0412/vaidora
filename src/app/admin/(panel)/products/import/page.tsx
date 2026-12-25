import type { Metadata } from "next";
import { CsvImport } from "@/components/admin/csv-import";
import { PageHead } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";

export const metadata: Metadata = { title: "Import products" };
export default async function ImportPage() {
  await requireStaff("owner", "pharmacist", "staff");
  return <><PageHead title="Import products" note="Export the current list, edit it in a spreadsheet, and upload it here. Rows are matched by web address name: known ones are updated, new ones are added." /><CsvImport /></>;
}
