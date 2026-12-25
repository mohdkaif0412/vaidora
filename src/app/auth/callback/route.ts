import { NextResponse, type NextRequest } from "next/server";
import { mergeGuestCart } from "@/lib/cart";
import { env } from "@/lib/env";
import { isLocale, localePath } from "@/lib/i18n/config";
import { safeNext } from "@/lib/safe-next";
import { userClient } from "@/lib/supabase/server";

/** Where the link in a sign-in email lands. The one-time code only works in the browser that asked for it. */
export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams, wanted = p.get("lang") ?? "", lang = isLocale(wanted) ? wanted : "en";
  const go = (path: string) => NextResponse.redirect(new URL(path, env.NEXT_PUBLIC_SITE_URL));
  const code = p.get("code");
  const supabase = await userClient();
  const { data, error } = code ? await supabase.auth.exchangeCodeForSession(code) : { data: null, error: true };
  if (error || !data?.user) return go(`${localePath(lang, "/login")}?link=expired`);
  await mergeGuestCart(data.user.id);
  await supabase.from("profiles").update({ locale: lang }).eq("user_id", data.user.id);
  return go(safeNext(p.get("next"), lang));
}
