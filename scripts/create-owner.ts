/**
 * Creates the first Owner. Run: npm run owner:create -- --email you@shop.in --name "Your Name"
 * The password is typed at a hidden prompt, or read from OWNER_PASSWORD for automation. There is no default.
 */
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { parseArgs } from "node:util";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "../src/lib/database.types";

function askHidden(question: string) {
  process.stdout.write(question);
  const rl = createInterface({ input: process.stdin, output: new Writable({ write: (_c, _e, done) => done() }), terminal: true });
  return new Promise<string>((resolve) => rl.question("", (answer) => { rl.close(); process.stdout.write("\n"); resolve(answer); }));
}

async function main() {
  const { values } = parseArgs({ options: { email: { type: "string" }, name: { type: "string" }, "reg-no": { type: "string" } } });
  const password = process.env.OWNER_PASSWORD ?? (await askHidden("Choose a password (12 characters or more): "));
  const input = z.object({
    url: z.url(), key: z.string().min(20), email: z.email(), name: z.string().min(1).max(120),
    regNo: z.string().min(3).max(60).optional(), password: z.string().min(12, "Password must be at least 12 characters"),
  }).safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL, key: process.env.SUPABASE_SECRET_KEY,
    email: values.email?.toLowerCase(), name: values.name, regNo: values["reg-no"], password,
  });
  if (!input.success) throw new Error(z.prettifyError(input.error));
  const { url, key, email, name, regNo } = input.data;
  const db = createClient<Database>(url, key, { auth: { persistSession: false } });

  const { count, error: countError } = await db.from("staff_members").select("user_id", { count: "exact", head: true }).eq("role", "owner");
  if (countError) throw countError;
  if (count) throw new Error("An owner already exists. Add more staff from the admin panel.");

  const { data, error } = await db.auth.admin.createUser({ email, password: input.data.password, email_confirm: true });
  if (error) throw error;
  const { error: staffError } = await db.from("staff_members")
    .insert({ user_id: data.user.id, role: "owner", display_name: name, pharmacist_reg_no: regNo ?? null });
  if (staffError) {
    await db.auth.admin.deleteUser(data.user.id);
    throw staffError;
  }
  console.log(`Owner created for ${email}. Sign in at /admin/login`);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
