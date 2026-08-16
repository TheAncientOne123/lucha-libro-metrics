"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FieldError } from "@/components/form-controls";

export type PromptProviderOption = {
  id: string;
  name: string;
  username: string;
  isActive: boolean;
};

function searchable(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function PromptProviderPicker({
  readers,
  initialId,
  errors,
}: {
  readers: PromptProviderOption[];
  initialId?: string | null;
  errors?: string[];
}) {
  const initialReader = readers.find((reader) => reader.id === initialId);
  const [selectedId, setSelectedId] = useState(initialReader?.id ?? "");
  const [query, setQuery] = useState(initialReader ? `@${initialReader.username} — ${initialReader.name}` : "");
  const [open, setOpen] = useState(false);
  const suggestions = useMemo(() => {
    const trimmed = query.trimStart();
    if (!trimmed.startsWith("@")) return [];
    const needle = searchable(trimmed.slice(1));
    return readers
      .filter((reader) => !needle || searchable(`${reader.username} ${reader.name}`).includes(needle))
      .slice(0, 8);
  }, [query, readers]);

  return (
    <div className="relative">
      <label className="label" htmlFor="promptProviderSearch">Persona que proporcionó las palabras</label>
      <input type="hidden" name="promptProviderUserId" value={selectedId} />
      <input
        className="input"
        id="promptProviderSearch"
        name="promptProviderSearch"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open && suggestions.length > 0}
        aria-controls="prompt-provider-options"
        autoComplete="off"
        placeholder="Escribe @ para buscar un lector"
        value={query}
        required
        onChange={(event) => {
          const value = event.target.value;
          setQuery(value);
          setSelectedId("");
          setOpen(value.trimStart().startsWith("@"));
        }}
        onFocus={() => setOpen(query.trimStart().startsWith("@"))}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
      />
      <FieldError errors={errors} />
      {!readers.length && <p className="mt-2 text-sm text-red-700">No hay lectores registrados. <Link className="font-semibold underline" href="/admin/users/new">Crea uno primero</Link>.</p>}
      {open && suggestions.length > 0 && (
        <ul id="prompt-provider-options" role="listbox" className="absolute z-20 mt-2 max-h-72 w-full overflow-y-auto rounded-xl border border-stone-200 bg-white p-1 shadow-card">
          {suggestions.map((reader) => (
            <li key={reader.id} role="option" aria-selected={reader.id === selectedId}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-stone-100"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  setSelectedId(reader.id);
                  setQuery(`@${reader.username} — ${reader.name}`);
                  setOpen(false);
                }}
              >
                <span><strong>@{reader.username}</strong> <span className="text-stone-500">— {reader.name}</span></span>
                {!reader.isActive && <span className="text-xs text-stone-400">Inactivo</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && query.trimStart().startsWith("@") && !suggestions.length && readers.length > 0 && <p className="absolute z-20 mt-2 w-full rounded-xl border border-stone-200 bg-white p-3 text-sm text-stone-500 shadow-card">No se encontraron lectores.</p>}
    </div>
  );
}
