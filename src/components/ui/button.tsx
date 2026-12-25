import type { ComponentProps } from "react";

const base = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full text-base font-semibold transition-colors disabled:opacity-60";
const variants = {
  primary: "bg-green px-7 text-white hover:bg-green-hover",
  accent: "bg-amber px-7 text-ink hover:bg-[#ffc548]",
  secondary: "border-2 border-green bg-white px-6 text-green hover:bg-green-tint",
  quiet: "px-3 text-ink underline decoration-coral decoration-2 underline-offset-4 hover:decoration-ink",
};
export type ButtonVariant = keyof typeof variants;
export const buttonClass = (variant: ButtonVariant = "primary", extra = "") => `${base} ${variants[variant]} ${extra}`;

export function Button({ variant = "primary", className = "", type = "button", ...props }: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}
