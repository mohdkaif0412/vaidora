import type { Metadata } from "next";
import { ActionForm, AField } from "@/components/admin/action-form";
import { PageHead, Panel } from "@/components/admin/ui";
import { setPassword } from "@/lib/admin/actions";
import { requireStaff } from "@/lib/auth";

export const metadata: Metadata = { title: "Your password" };
export default async function ProfilePage() {
  await requireStaff();
  return <><PageHead title="Your password" note="Optional. You can always sign in with an emailed code instead." /><Panel className="max-w-md"><ActionForm action={setPassword} submit="Save password"><AField id="password" name="password" type="password" autoComplete="new-password" label="New password" hint="At least 12 characters" /><AField id="again" name="again" type="password" autoComplete="new-password" label="Type it again" /></ActionForm></Panel></>;
}
