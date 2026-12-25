import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"input">, "id"> & { id: string; label: string; hint?: string; error?: string };

export function Field({ id, label, hint, error, className = "", ...props }: Props) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="grid content-start gap-2">
      <label htmlFor={id} className="font-semibold">{label}</label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`min-h-12 w-full rounded-md border bg-white px-4 text-base placeholder:text-ink-soft ${error ? "border-danger" : "border-line-strong"} ${className}`}
        {...props}
      />
      {hint && <p id={`${id}-hint`} className="text-sm text-ink-soft">{hint}</p>}
      {error && <p id={`${id}-error`} className="text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}

export function FormError({ children }: { children?: React.ReactNode }) {
  return (
    <div role="alert" aria-live="assertive" className="empty:contents">
      {children && <p className="rounded-md bg-danger-tint px-4 py-3 font-medium text-danger">{children}</p>}
    </div>
  );
}
