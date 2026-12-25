import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Database } from "@/lib/database.types";
import { userClient } from "@/lib/supabase/server";

export type StaffRole = Database["public"]["Enums"]["staff_role"];
export const ROLE_LABEL: Record<StaffRole, string> = {
  owner: "Owner", pharmacist: "Pharmacist", staff: "Staff", delivery: "Delivery",
};

export const getUser = cache(async () => {
  const supabase = await userClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  return { id: data.claims.sub, email: data.claims.email ?? null };
});

/** Reads the role from the database each time, so a deactivated member loses access at once. */
export const getStaff = cache(async () => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await userClient();
  const { data, error } = await supabase
    .from("staff_members")
    .select("user_id, role, display_name, pharmacist_reg_no")
    .eq("user_id", user.id)
    .eq("active", true)
    .maybeSingle();
  if (error) throw error;
  return data;
});

/** Call at the top of every admin page and action. With no roles given, any active staff member passes. */
export async function requireStaff(...roles: StaffRole[]) {
  const staff = await getStaff();
  if (!staff) redirect("/admin/login");
  if (roles.length && !roles.includes(staff.role)) redirect("/admin/no-access");
  return staff;
}
