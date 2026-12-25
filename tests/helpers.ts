import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Page } from "@playwright/test";
import type { Database } from "../src/lib/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
// These tests create and delete accounts, so they refuse to run against a hosted project.
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) throw new Error("Tests only run against local Supabase");

export const db = createClient<Database>(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
type Role = Database["public"]["Enums"]["staff_role"];

export async function createStaff(role: Role) {
  const email = `e2e-${role}-${randomUUID().slice(0, 8)}@test.local`;
  const password = randomBytes(12).toString("hex");
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  const { error: e2 } = await db.from("staff_members").insert({
    user_id: data.user.id, role, display_name: `Test ${role}`, pharmacist_reg_no: role === "pharmacist" ? "TEST-REG" : null,
  });
  if (e2) throw e2;
  return { id: data.user.id, email, password };
}

export function sql(query: string) {
  return execFileSync("docker", ["exec", "-i", "supabase_db_vaidora", "psql", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-qAt"], { input: query, encoding: "utf8" }).trim();
}

/** Removes a test account and everything it did, and puts its stock back. Bypasses the append-only and last-owner triggers. */
export function removeUser(id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error("bad id");
  sql(`begin;
    set local session_replication_role = replica;
    create temp table o on commit drop as select id from public.orders where user_id = '${id}';
    create temp table i on commit drop as select id from public.order_items where order_id in (select id from o);
    update public.batches b set qty_reserved = b.qty_reserved - r.held, qty_on_hand = b.qty_on_hand + r.sold
      from (select batch_id, coalesce(sum(qty) filter (where status = 'active'), 0) held, coalesce(sum(qty) filter (where status = 'consumed'), 0) sold
        from public.stock_reservations where order_item_id in (select id from i) group by batch_id) r where r.batch_id = b.id;
    delete from public.stock_reservations where order_item_id in (select id from i);
    delete from public.prescription_approvals where order_item_id in (select id from i) or pharmacist_id = '${id}';
    delete from public.refunds where payment_id in (select id from public.payments where order_id in (select id from o));
    delete from public.payments where order_id in (select id from o);
    delete from public.invoices where order_id in (select id from o);
    delete from public.order_events where order_id in (select id from o);
    delete from public.order_notes where order_id in (select id from o) or author = '${id}';
    delete from public.coupon_redemptions where user_id = '${id}';
    delete from public.notifications where user_id = '${id}';
    delete from public.prescriptions where user_id = '${id}';
    delete from public.order_items where id in (select id from i);
    delete from public.orders where user_id = '${id}';
    delete from public.staff_members where user_id = '${id}';
    set local session_replication_role = origin;
    delete from auth.users where id = '${id}';
  commit;`);
}

export async function createCustomer(withAddress = true) {
  const email = `e2e-${randomUUID().slice(0, 8)}@test.local`;
  const { data, error } = await db.auth.admin.createUser({ email, email_confirm: true });
  if (error) throw error;
  if (withAddress) {
    const { error: e2 } = await db.from("addresses").insert({ user_id: data.user.id, recipient: "Asha Test", phone: "+919876543210", line1: "12 Test Lane", city: "New Delhi", state: "Delhi", pincode: "110001", is_default: true });
    if (e2) throw e2;
  }
  return { id: data.user.id, email };
}

/** Signs in through the real form. */
export async function customerSignIn(page: Page, email: string, next = "/account") {
  await page.goto(`/login?next=${next}`);
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("6-digit code").fill(await readCode(email));
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL((url) => url.pathname === next);
}

/** The smallest real PNG. */
export const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

export async function staffSignIn(page: Page, user: { email: string; password: string }) {
  await page.goto("/admin/login");
  await page.getByLabel("Work email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((url) => url.pathname === "/admin");
}

/** Reads the sign-in code from Mailpit, the local mailbox. */
export async function readCode(email: string) {
  for (let i = 0; i < 40; i++) {
    const list = await (await fetch(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json();
    if (list.messages?.[0]) {
      const mail = await (await fetch(`http://127.0.0.1:54324/api/v1/message/${list.messages[0].ID}`)).json();
      const code = /\b\d{6}\b/.exec(mail.Text)?.[0];
      if (code) return code;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("No sign-in email arrived");
}
