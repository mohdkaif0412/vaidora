import type { Metadata } from "next";
import { StaffLoginForm } from "@/components/admin/staff-login-form";
import { Wordmark } from "@/components/brand/logo";

export const metadata: Metadata = { title: "Staff sign in" };

export default function StaffLoginPage() {
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-md content-center gap-10 px-5 py-12">
      <Wordmark />
      <StaffLoginForm />
    </main>
  );
}
