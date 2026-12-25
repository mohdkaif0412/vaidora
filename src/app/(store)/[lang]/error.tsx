"use client";
import { Button } from "@/components/ui/button";

export default function StoreError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="shell grid justify-items-start gap-5 pt-20">
      <h1 className="text-3xl sm:text-4xl">Something went wrong</h1>
      <p className="text-ink-soft">Your cart is safe. Try again, or call the store. <span lang="hi">कुछ गड़बड़ हुई। फिर कोशिश करें।</span></p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
