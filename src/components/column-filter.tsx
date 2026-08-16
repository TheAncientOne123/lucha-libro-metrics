"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

export type FilterOption = { value: string; label: string };

function FilterShell({ label, active, param, children }: { label: string; active: boolean; param: string; children: React.ReactNode }) {
  return (
    <details className="group min-w-28" data-testid={`filter-${param}`}>
      <summary className="flex cursor-pointer list-none items-center gap-1 whitespace-nowrap font-semibold [&::-webkit-details-marker]:hidden">
        {label}
        <span aria-hidden className={active ? "text-accent" : "text-stone-400"}>{active ? "●" : "▾"}</span>
      </summary>
      <div className="mt-2 min-w-40 normal-case tracking-normal">{children}</div>
    </details>
  );
}

export function SelectColumnFilter({ label, param, value, options, allLabel = "Todos" }: { label: string; param: string; value?: string; options: FilterOption[]; allLabel?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  function update(nextValue: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (nextValue) params.set(param, nextValue); else params.delete(param);
    params.delete("page");
    startTransition(() => router.replace(`${pathname}${params.size ? `?${params}` : ""}`, { scroll: false }));
  }

  return (
    <FilterShell label={label} active={Boolean(value)} param={param}>
      <select className="input min-w-44 text-xs" aria-label={`Filtrar ${label}`} value={value ?? ""} disabled={pending} onChange={(event) => update(event.target.value)}>
        <option value="">{allLabel}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </FilterShell>
  );
}

export function DateColumnFilter({ from, to }: { from?: string; to?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function submit(formData: FormData) {
    const params = new URLSearchParams(searchParams.toString());
    for (const key of ["from", "to"]) {
      const value = String(formData.get(key) ?? "");
      if (value) params.set(key, value); else params.delete(key);
    }
    params.delete("page");
    router.replace(`${pathname}${params.size ? `?${params}` : ""}`, { scroll: false });
  }

  return (
    <FilterShell label="Actualizada" active={Boolean(from || to)} param="updatedAt">
      <form action={submit} className="space-y-2">
        <label className="block text-xs font-medium text-stone-500">Desde<input className="input mt-1" type="date" name="from" defaultValue={from} /></label>
        <label className="block text-xs font-medium text-stone-500">Hasta<input className="input mt-1" type="date" name="to" defaultValue={to} /></label>
        <button className="button-secondary w-full text-xs">Aplicar</button>
      </form>
    </FilterShell>
  );
}
