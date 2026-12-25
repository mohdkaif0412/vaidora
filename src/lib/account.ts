import "server-only";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { localePath } from "@/lib/i18n/config";
import { pageLocale } from "@/lib/page";
import { userClient } from "@/lib/supabase/server";

export async function accountPage(params: Promise<{ lang: string }>) {
  const base = await pageLocale(params);
  const user = await getUser();
  if (!user) redirect(localePath(base.lang, "/login"));
  return { ...base, user, db: await userClient() };
}
