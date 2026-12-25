import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { buttonClass } from "@/components/ui/button";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = { title: "Page not found | Vaidora", robots: { index: false } };

export default function GlobalNotFound() {
  return (
    <html lang="en" className={fontVariables}>
      <body>
        <main className="shell grid min-h-dvh content-center justify-items-start gap-6">
          <Wordmark />
          <h1 className="text-3xl sm:text-4xl">We couldn&apos;t find that page</h1>
          <p className="text-ink-soft">The link may be old or mistyped. <span lang="hi">यह पेज नहीं मिला।</span></p>
          <Link href="/" className={buttonClass()}>Go to the home page</Link>
        </main>
      </body>
    </html>
  );
}
