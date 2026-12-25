import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { requireStaff } from "@/lib/auth";

export const metadata: Metadata = { title: "No access" };

export default async function NoAccessPage() {
  await requireStaff();
  return (
    <>
      <h1 className="text-2xl">Your role can&apos;t open that page</h1>
      <p className="mt-2 mb-8 max-w-prose text-ink-soft">Ask the store owner if you need access.</p>
      <Link href="/admin" className={buttonClass("secondary")}>Back to overview</Link>
    </>
  );
}
