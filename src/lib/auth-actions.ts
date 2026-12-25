"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { mergeGuestCart } from "@/lib/cart";
import { env } from "@/lib/env";
import { isLocale, localePath } from "@/lib/i18n/config";
import { safeNext } from "@/lib/safe-next";
import { clientIp, withinLimit } from "@/lib/rate-limit";
import { userClient } from "@/lib/supabase/server";

type LoginError = "email" | "phone" | "code" | "wrong" | "limit" | "failed";
export type LoginState = { step: "identify" | "code"; channel: "email" | "phone"; to?: string; error?: LoginError };

const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));
const phoneSchema = z.string().transform((v) => v.replace(/[\s-]/g, "").replace(/^(\+91|0)/, ""))
  .pipe(z.string().regex(/^[6-9]\d{9}$/)).transform((v) => `+91${v}`);
const codeSchema = z.string().trim().regex(/^\d{6}$/);

const parseIdentity = (channel: "email" | "phone", value: unknown) =>
  (channel === "phone" ? phoneSchema : emailSchema).safeParse(value ?? "");
// Phone OTP needs an SMS provider in Supabase. Until the flag is on, the server refuses it too.
const readChannel = (form: FormData) => (env.NEXT_PUBLIC_PHONE_OTP_ENABLED && form.get("channel") === "phone" ? "phone" : "email");

export async function requestCode(_: LoginState, form: FormData): Promise<LoginState> {
  const channel = readChannel(form);
  const to = parseIdentity(channel, form.get("to"));
  if (!to.success) return { step: "identify", channel, error: channel };
  if (!(await withinLimit("otp-send", to.data, await clientIp()))) return { step: "identify", channel, to: to.data, error: "limit" };

  // The email holds a link, a code, or both, depending on how Supabase is set up. This is where the link returns to.
  const lang = String(form.get("lang")), back = new URLSearchParams({ lang, next: safeNext(form.get("next"), isLocale(lang) ? lang : "en") });
  const supabase = await userClient();
  const { error } = await supabase.auth.signInWithOtp(channel === "phone" ? { phone: to.data } : { email: to.data, options: { emailRedirectTo: `${env.NEXT_PUBLIC_SITE_URL}/auth/callback?${back}` } });
  if (error) {
    console.error("requestCode failed", error.code);
    return { step: "identify", channel, to: to.data, error: "failed" };
  }
  return { step: "code", channel, to: to.data };
}

export async function verifyCode(_: LoginState, form: FormData): Promise<LoginState> {
  const channel = readChannel(form);
  const to = parseIdentity(channel, form.get("to"));
  if (!to.success) return { step: "identify", channel, error: channel };
  const token = codeSchema.safeParse(form.get("code"));
  if (!token.success) return { step: "code", channel, to: to.data, error: "code" };
  if (!(await withinLimit("otp-verify", to.data, await clientIp()))) return { step: "code", channel, to: to.data, error: "limit" };

  const supabase = await userClient();
  const { data, error } = await supabase.auth.verifyOtp(
    channel === "phone" ? { phone: to.data, token: token.data, type: "sms" } : { email: to.data, token: token.data, type: "email" },
  );
  if (error || !data.user) return { step: "code", channel, to: to.data, error: "wrong" };
  await mergeGuestCart(data.user.id);

  const lang = String(form.get("lang"));
  if (isLocale(lang)) await supabase.from("profiles").update({ locale: lang }).eq("user_id", data.user.id);
  redirect(safeNext(form.get("next"), isLocale(lang) ? lang : "en"));
}

export async function signOut(form: FormData) {
  const supabase = await userClient();
  await supabase.auth.signOut({ scope: "local" });
  const lang = String(form.get("lang"));
  redirect(form.get("area") === "admin" ? "/admin/login" : localePath(isLocale(lang) ? lang : "en", "/"));
}

const staffSchema = z.object({ email: emailSchema, password: z.string().min(1).max(200) });

export async function staffSignIn(_: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const wrong = { error: "Email or password is wrong, or this account has no staff access." };
  const input = staffSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!input.success) return { error: "Enter your work email and password." };
  if (!(await withinLimit("staff-login", input.data.email, await clientIp()))) {
    return { error: "Too many attempts. Please wait 15 minutes and try again." };
  }
  const supabase = await userClient();
  const { data, error } = await supabase.auth.signInWithPassword(input.data);
  if (error) return wrong;
  const { data: staff } = await supabase.from("staff_members").select("user_id").eq("user_id", data.user.id).eq("active", true).maybeSingle();
  if (!staff) {
    await supabase.auth.signOut({ scope: "local" });
    return wrong;
  }
  redirect("/admin");
}
