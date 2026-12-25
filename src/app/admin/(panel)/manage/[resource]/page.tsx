import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ACheck, ActionForm, AField, ASelect, AText } from "@/components/admin/action-form";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { first, PageHead, Panel, Table, Tag, Td } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { deleteResource, saveResource } from "@/lib/admin/actions";
import { RESOURCES, type FieldDef } from "@/lib/admin/resources";
import { requireStaff } from "@/lib/auth";
import { money, rupees } from "@/lib/format";
import { userClient } from "@/lib/supabase/server";

type Row = Record<string, string | number | boolean | null>;
export async function generateMetadata({ params }: PageProps<"/admin/manage/[resource]">): Promise<Metadata> {
  return { title: RESOURCES[(await params).resource]?.title ?? "Not found" };
}
const istInput = (iso: string) => new Date(new Date(iso).getTime() + 19_800_000).toISOString().slice(0, 16);

export default async function ManagePage({ params, searchParams }: PageProps<"/admin/manage/[resource]">) {
  const name = (await params).resource;
  const r = Object.hasOwn(RESOURCES, name) ? RESOURCES[name] : undefined;
  if (!r) notFound();
  await requireStaff(...r.roles);
  const query = await searchParams;
  const db = await userClient();
  const { data, error } = await db.from(r.table as "brands").select("*").order(r.order as "name").limit(500);
  if (error) throw error;
  const rows = data as unknown as Row[];
  const editing = first(query.edit);
  const row = editing && editing !== "new" ? rows.find((x) => x[r.id] === editing) : undefined;
  const needs = new Set(r.fields.map((f) => f.source));
  const [products, categories] = await Promise.all([
    editing && needs.has("products") ? db.from("products").select("id, name").eq("schedule", "OTC").is("archived_at", null).order("name") : null,
    editing && needs.has("categories") ? db.from("categories").select("id, name").order("sort") : null,
  ]);
  const options = (f: FieldDef): [string, string][] => f.options ?? ((f.source === "products" ? products : categories)?.data ?? []).map((x) => [x.id, x.name]);
  const show = (c: string, v: Row[string]) => {
    const f = r.fields.find((x) => x.name === c);
    if (typeof v === "boolean") return v ? "Yes" : <Tag>No</Tag>;
    if (v === null) return "";
    return f?.type === "money" ? money(Number(v)) : f?.type === "datetime" ? istInput(String(v)).replace("T", " ") : f?.options?.find(([k]) => k === v)?.[1] ?? String(v);
  };
  return (
    <>
      <PageHead title={r.title} note={r.note}>{!editing && <Link className={buttonClass()} href={`/admin/manage/${name}?edit=new`}>Add {r.one}</Link>}</PageHead>
      {query.saved && !editing && <p role="status" className="mb-4 font-medium">Saved.</p>}
      {editing && (
        <Panel title={row ? `Edit ${r.one}` : `Add ${r.one}`} className="mb-6 max-w-3xl">
          <ActionForm action={saveResource} submit="Save" hidden={{ _resource: name, _id: row ? String(row[r.id]) : "" }}>
            {r.fields.map((f) => {
              const v = row?.[f.name];
              const value = v === null || v === undefined ? "" : f.type === "money" ? rupees(Number(v)) : f.type === "datetime" ? istInput(String(v)) : String(v);
              if (f.type === "check") return <ACheck key={f.name} name={f.name} label={f.label} defaultChecked={row ? Boolean(v) : name !== "banners"} />;
              if (f.type === "select") return <ASelect key={f.name} name={f.name} label={f.label} defaultValue={value} placeholder={f.required ? "Choose" : "None"} options={options(f)} />;
              if (f.type === "textarea") return <AText key={f.name} name={f.name} label={f.label} defaultValue={value} />;
              return <AField key={f.name} id={f.name} name={f.name} label={f.label} hint={f.hint} defaultValue={value || (!row && f.name === "sort" ? "10" : !row && f.name === "per_user_limit" ? "1" : "")} type={f.type === "datetime" ? "datetime-local" : "text"} inputMode={f.type === "int" ? "numeric" : f.type === "money" ? "decimal" : undefined} />;
            })}
          </ActionForm>
          <Link href={`/admin/manage/${name}`} className={buttonClass("quiet", "mt-3 -ml-3")}>Close without saving</Link>
        </Panel>
      )}
      <Table label={r.title} head={[...r.columns.map((c) => r.fields.find((f) => f.name === c)?.label ?? c), ""]} empty={`No ${r.title.toLowerCase()} yet.`}>
        {rows.map((x) => (
          <tr key={String(x[r.id])}>{r.columns.map((c, i) => <Td key={c} className={i === 0 ? "font-semibold" : ""}>{show(c, x[c])}</Td>)}
            <Td><div className="flex justify-end gap-5"><Link className="underline underline-offset-4" href={`/admin/manage/${name}?edit=${x[r.id]}`} aria-label={`Edit ${x[r.columns[0]]}`}>Edit</Link>{r.canDelete && <ConfirmDelete action={deleteResource} hidden={{ _resource: name, _id: String(x[r.id]) }} name={String(x[r.columns[0]])} />}</div></Td></tr>
        ))}
      </Table>
    </>
  );
}
