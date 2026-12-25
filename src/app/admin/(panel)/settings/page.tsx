import type { Metadata } from "next";
import { ACheck, ActionForm, AField } from "@/components/admin/action-form";
import { PageHead, Panel } from "@/components/admin/ui";
import { saveSettings } from "@/lib/admin/actions";
import { requireStaff } from "@/lib/auth";
import { userClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Store details" };
export default async function SettingsPage() {
  await requireStaff("owner");
  const { data: s, error } = await (await userClient()).from("store_settings").select("*").single();
  if (error) throw error;
  const hours = s.hours as { open: string; close: string }[];
  const f = (name: string, label: string, value: string, extra = {}) => <AField id={name} name={name} label={label} defaultValue={value} {...extra} />;
  return (
    <>
      <PageHead title="Store details" note="Shown in the footer, on the contact page and on every invoice." />
      <Panel className="max-w-3xl">
        <ActionForm action={saveSettings} submit="Save details">
          {f("store_name", "Store name", s.store_name)}{f("address", "Address", s.address)}
          <div className="grid gap-5 sm:grid-cols-2">{f("state", "State", s.state)}{f("state_code", "GST state code", s.state_code)}{f("phone", "Phone", s.phone, { hint: "Like +919876543210" })}{f("whatsapp", "WhatsApp number", s.whatsapp, { hint: "Like 919876543210" })}{f("email", "Email", s.email, { type: "email" })}{f("map_url", "Google Maps link", s.map_url)}
            {f("weekday_open", "Mon to Sat, opens", hours[0].open, { type: "time" })}{f("weekday_close", "Mon to Sat, closes", hours[0].close, { type: "time" })}{f("sunday_open", "Sunday, opens", hours[1].open, { type: "time" })}{f("sunday_close", "Sunday, closes", hours[1].close, { type: "time" })}
            {f("drug_licence_no", "Drug licence number", s.drug_licence_no)}{f("gstin", "GSTIN", s.gstin)}{f("pharmacist_name", "Registered pharmacist", s.pharmacist_name)}{f("pharmacist_reg_no", "Pharmacist registration number", s.pharmacist_reg_no)}</div>
          <ACheck name="is_real" label="These are the store's real details. Remove the sample marking." defaultChecked={!s.is_placeholder} />
        </ActionForm>
      </Panel>
    </>
  );
}
