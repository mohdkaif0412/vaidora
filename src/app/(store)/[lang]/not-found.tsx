import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="shell grid justify-items-start gap-5 pt-20">
      <h1 className="text-3xl sm:text-4xl">We couldn&apos;t find that page</h1>
      <p className="text-ink-soft">The link may be old, or the product may no longer be sold. <span lang="hi">यह पेज नहीं मिला।</span></p>
      <Link href="/shop" className={buttonClass()}>Browse products</Link>
    </div>
  );
}
