import type { Metadata } from "next";
import { ACheck, ActionForm, AField, ASelect } from "@/components/admin/action-form";
import { PageHead, Panel, Table, Tag, Td } from "@/components/admin/ui";
import { addStaff, updateStaff } from "@/lib/admin/actions";
import { ROLE_LABEL, requireStaff } from "@/lib/auth";
import { userClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Staff" };
const roles = Object.entries(ROLE_LABEL);
export default async function StaffPage() {
  await requireStaff("owner");
  const { data, error } = await (await userClient()).from("staff_members").select("user_id, display_name, role, pharmacist_reg_no, active").order("display_name");
  if (error) throw error;
  return (
    <>
      <PageHead title="Staff" note="Only owners can see this page. Turning someone off locks them out on their next click." />
      <Table label="Staff" head={["Name", "Role", "Pharmacist reg. no.", "Status", ""]} empty="No staff yet.">
        {data.map((m) => (
          <tr key={m.user_id}><th scope="row" className="px-4 py-3 align-top font-semibold">{m.display_name}</th><Td>{ROLE_LABEL[m.role]}</Td><Td>{m.pharmacist_reg_no ?? "None"}</Td><Td>{m.active ? "Active" : <Tag tone="bad">Off</Tag>}</Td>
            <Td><details><summary className="cursor-pointer underline underline-offset-4">Edit</summary><div className="w-64 pt-3"><ActionForm action={updateStaff} submit="Save" variant="secondary" className="grid gap-3" hidden={{ user_id: m.user_id }}>
              <AField id={`n-${m.user_id}`} name="display_name" label="Name" defaultValue={m.display_name} /><ASelect name="role" label="Role" options={roles} defaultValue={m.role} /><AField id={`p-${m.user_id}`} name="pharmacist_reg_no" label="Pharmacist reg. no." defaultValue={m.pharmacist_reg_no ?? ""} /><ACheck name="active" label="Active" defaultChecked={m.active} />
            </ActionForm></div></details></Td></tr>
        ))}
      </Table>
      <Panel title="Add someone" className="mt-6 max-w-3xl">
        <ActionForm action={addStaff} submit="Add to staff" key={data.length}>
          <div className="grid gap-5 sm:grid-cols-2"><AField id="display_name" name="display_name" label="Name" /><AField id="email" name="email" type="email" label="Email" hint="They'll sign in with a code sent here" /><ASelect name="role" label="Role" placeholder="Choose" options={roles} /><AField id="pharmacist_reg_no" name="pharmacist_reg_no" label="Pharmacist registration no." hint="Needed to approve prescriptions" /></div>
        </ActionForm>
      </Panel>
    </>
  );
}
