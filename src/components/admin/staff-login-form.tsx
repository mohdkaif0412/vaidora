"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { staffSignIn } from "@/lib/auth-actions";

export function StaffLoginForm() {
  const [state, action, pending] = useActionState(staffSignIn, {});
  return (
    <form action={action} className="grid gap-6">
      <h1 className="text-3xl">Staff sign in</h1>
      <FormError>{state.error}</FormError>
      <Field id="email" name="email" type="email" label="Work email" autoComplete="username" required />
      <Field id="password" name="password" type="password" label="Password" autoComplete="current-password" required />
      <Button type="submit" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
      <Link href="/login?next=/admin" prefetch={false} className="font-semibold underline decoration-mist decoration-2 underline-offset-4 hover:decoration-ink">Email me a code instead</Link>
    </form>
  );
}
