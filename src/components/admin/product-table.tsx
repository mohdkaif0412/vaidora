"use client";

import {
  columnFilteringFeature, createColumnHelper, createFilteredRowModel, createPaginatedRowModel, createSortedRowModel, filterFn_includesString, globalFilteringFeature,
  rowPaginationFeature, rowSortingFeature, sortFn_alphanumeric, sortFn_basic, sortFn_text, tableFeatures, useTable,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/format";

export type ProductRow = { id: string; name: string; brand: string; category: string; schedule: string; mrp: number; price: number; stock: number };
const features = tableFeatures({
  columnFilteringFeature, globalFilteringFeature, rowSortingFeature, rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(), sortedRowModel: createSortedRowModel(), paginatedRowModel: createPaginatedRowModel(),
  filterFns: { includesString: filterFn_includesString }, sortFns: { alphanumeric: sortFn_alphanumeric, text: sortFn_text, basic: sortFn_basic },
});
const c = createColumnHelper<typeof features, ProductRow>();
const columns = c.columns([
  c.accessor("name", { header: "Product", cell: (i) => <Link className="font-semibold underline underline-offset-4" href={`/admin/products/${i.row.original.id}`}>{i.getValue()}</Link> }),
  c.accessor("brand", { header: "Brand" }), c.accessor("category", { header: "Category" }), c.accessor("schedule", { header: "Schedule" }),
  c.accessor("mrp", { header: "MRP", cell: (i) => money(i.getValue()), enableGlobalFilter: false }), c.accessor("price", { header: "Price", cell: (i) => money(i.getValue()), enableGlobalFilter: false }), c.accessor("stock", { header: "On hand", enableGlobalFilter: false }),
]);

export function ProductTable({ rows }: { rows: ProductRow[] }) {
  const table = useTable({ features, data: rows, columns, globalFilterFn: "includesString", initialState: { pagination: { pageIndex: 0, pageSize: 25 } } });
  const { pageIndex } = table.state.pagination;
  return (
    <>
      <input type="search" value={table.state.globalFilter ?? ""} onChange={(e) => { table.setGlobalFilter(e.target.value); table.setPageIndex(0); }} aria-label="Filter products" placeholder="Filter by name, brand, category or schedule" className="mb-4 min-h-11 w-full max-w-md rounded-md border border-line-strong bg-white px-4" />
      <div className="overflow-x-auto rounded-lg border border-mist bg-white" role="region" aria-label="Products" tabIndex={0}>
        <table className="price w-full text-left">
          <thead className="border-b border-mist text-sm text-ink-soft">{table.getHeaderGroups().map((g) => <tr key={g.id}>{g.headers.map((h) => {
            const s = h.column.getIsSorted();
            const Icon = s === "asc" ? ArrowUp : s === "desc" ? ArrowDown : ArrowUpDown;
            return <th key={h.id} scope="col" aria-sort={s === "asc" ? "ascending" : s === "desc" ? "descending" : "none"} className="px-1 py-1 whitespace-nowrap"><button type="button" onClick={h.column.getToggleSortingHandler()} className="inline-flex min-h-10 items-center gap-1.5 rounded-sm px-3 font-semibold hover:bg-porcelain"><table.FlexRender header={h} /><Icon className="size-3.5" aria-hidden="true" /></button></th>;
          })}</tr>)}</thead>
          <tbody className="divide-y divide-mist">{table.getRowModel().rows.map((r) => <tr key={r.id}>{r.getAllCells().map((cell) => <td key={cell.id} className="px-4 py-3"><table.FlexRender cell={cell} /></td>)}</tr>)}</tbody>
        </table>
        {!table.getRowModel().rows.length && <p className="p-6 text-ink-soft">No products match.</p>}
      </div>
      {table.getPageCount() > 1 && <div className="mt-4 flex items-center gap-4"><Button variant="secondary" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}>Previous</Button><span className="price">Page {pageIndex + 1} of {table.getPageCount()}</span><Button variant="secondary" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>Next</Button></div>}
    </>
  );
}
