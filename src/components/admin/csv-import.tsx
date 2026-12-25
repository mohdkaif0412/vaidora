"use client";

import Papa from "papaparse";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { importProducts, type ImportRow } from "@/lib/admin/actions";
import { CSV_COLUMNS } from "@/lib/admin/product-schema";

type Outcome = Awaited<ReturnType<typeof importProducts>>;
export function CsvImport() {
  const [rows, setRows] = useState<ImportRow[]>();
  const [result, setResult] = useState<Outcome>();
  const [pending, start] = useTransition();
  const read = (file?: File) => {
    setRows(undefined);
    setResult(undefined);
    if (!file) return;
    Papa.parse<Record<string, string>>(file, {
      header: true, skipEmptyLines: "greedy", transformHeader: (h) => h.trim(),
      complete: ({ data, meta }) => {
        const missing = CSV_COLUMNS.slice(0, 13).filter((c) => !meta.fields?.includes(c));
        if (missing.length) return setResult({ error: `These columns are missing: ${missing.join(", ")}` });
        // Undo the apostrophe our export adds to stop spreadsheets running cells as formulas.
        const parsed = data.map((d, i) => ({ line: i + 2, data: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, (v ?? "").replace(/^'(?=[=+\-@])/, "").trim()])) }));
        start(async () => { const r = await importProducts(parsed, false); setResult(r); if (r.ok) setRows(parsed); });
      },
      error: () => setResult({ error: "That file couldn't be read as CSV." }),
    });
  };
  return (
    <div className="grid max-w-2xl gap-5 rounded-lg border border-mist bg-white p-6">
      <Field id="csv" type="file" accept=".csv,text/csv" label="CSV file" className="py-2.5" onChange={(e) => read(e.target.files?.[0])} />
      <div role="status">
        {pending && <p>Working…</p>}
        {!pending && result?.error && <p className="font-medium text-danger">{result.error}</p>}
        {!pending && result?.problems && <ul className="mt-2 list-disc pl-5">{result.problems.map((p) => <li key={p}>{p}</li>)}</ul>}
        {!pending && result?.ok === "ready" && <p className="font-medium">{result.count} products are ready to import.</p>}
        {!pending && result?.ok === "imported" && <p className="font-medium">{result.count} products imported.</p>}
      </div>
      {rows && result?.ok === "ready" && <Button className="justify-self-start" disabled={pending} onClick={() => start(async () => setResult(await importProducts(rows, true)))}>Import now</Button>}
    </div>
  );
}
