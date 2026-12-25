"use client";

import { createContext, startTransition, use, useActionState } from "react";
import { Button, type ButtonVariant } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import type { State } from "@/lib/admin/errors";

const Errors = createContext<Record<string, string>>({});

/** A form tied to a server action, showing its message and field errors. Values survive a failed save. */
export function ActionForm({ action, submit, children, className = "grid gap-5", variant = "primary", hidden, confirm }: {
  action: (s: State, f: FormData) => Promise<State>; submit: string; children?: React.ReactNode; className?: string; variant?: ButtonVariant; hidden?: Record<string, string>; confirm?: string;
}) {
  const [state, run, pending] = useActionState(action, {});
  return (
    <form className={className} noValidate onSubmit={(e) => {
      // Submitting by hand stops React from clearing the fields after an error.
      e.preventDefault();
      if (confirm && !window.confirm(confirm)) return;
      const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
      startTransition(() => run(data));
    }}>
      {Object.entries(hidden ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <Errors value={state.fields ?? {}}>{children}</Errors>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" variant={variant} disabled={pending}>{pending ? "Working…" : submit}</Button>
        <p role="status" className={state.error ? "font-medium text-danger" : "font-medium"}>{state.error ?? state.ok}</p>
      </div>
    </form>
  );
}
export function AField(props: React.ComponentProps<typeof Field> & { name: string }) {
  return <Field {...props} error={use(Errors)[props.name]} />;
}
export function ASelect({ name, label, options, defaultValue, placeholder, required }: { name: string; label: string; options: [string, string][]; defaultValue?: string; placeholder?: string; required?: boolean }) {
  const error = use(Errors)[name];
  return (
    <div className="grid content-start gap-2">
      <label htmlFor={name} className="font-semibold">{label}</label>
      <select id={name} name={name} defaultValue={defaultValue ?? ""} required={required} aria-invalid={error ? true : undefined} className={`min-h-12 w-full rounded-md border bg-white px-3 ${error ? "border-danger" : "border-line-strong"}`}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      {error && <p className="text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}
export function AText({ name, label, defaultValue, rows = 3 }: { name: string; label: string; defaultValue?: string; rows?: number }) {
  const error = use(Errors)[name];
  return (
    <div className="grid gap-2">
      <label htmlFor={name} className="font-semibold">{label}</label>
      <textarea id={name} name={name} rows={rows} defaultValue={defaultValue} aria-invalid={error ? true : undefined} className={`w-full rounded-md border bg-white px-4 py-3 ${error ? "border-danger" : "border-line-strong"}`} />
      {error && <p className="text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}
export const ACheck = ({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) => (
  <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-5 accent-green" />{label}</label>
);
