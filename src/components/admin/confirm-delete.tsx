"use client";
export function ConfirmDelete({ action, hidden, name }: { action: (f: FormData) => Promise<void>; hidden: Record<string, string>; name: string }) {
  return (
    <form action={action} onSubmit={(e) => { if (!window.confirm(`Delete "${name}"? This can't be undone.`)) e.preventDefault(); }}>
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}<button className="underline underline-offset-4" aria-label={`Delete ${name}`}>Delete</button>
    </form>
  );
}
