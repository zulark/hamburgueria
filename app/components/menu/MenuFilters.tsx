"use client";

import { cn } from "@/app/lib/cn";
import type { Tag } from "@/app/types/menu";

const filters: { tag: Tag; label: string }[] = [
  { tag: "veggie", label: "Veggie" },
  { tag: "picante", label: "Picante" },
  { tag: "mais-pedido", label: "Mais pedidos" },
];

interface MenuFiltersProps {
  query: string;
  tag: Tag | null;
  onQueryChange: (query: string) => void;
  onTagChange: (tag: Tag | null) => void;
}

export function MenuFilters({ query, tag, onQueryChange, onTagChange }: MenuFiltersProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <label className="relative block sm:w-80">
        <span className="sr-only">Buscar no cardápio</span>
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-paper/50"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Bacon, milkshake, cheddar…"
          className="w-full rounded-full border border-paper/20 bg-paper/5 py-3 pl-12 pr-4 text-paper placeholder:text-paper/40 focus:border-mustard focus:outline-none"
        />
      </label>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtros">
        {filters.map((filter) => {
          const pressed = tag === filter.tag;
          return (
            <button
              key={filter.tag}
              type="button"
              aria-pressed={pressed}
              onClick={() => onTagChange(pressed ? null : filter.tag)}
              className={cn(
                "rounded-full border px-4 py-2 text-sm font-semibold transition active:scale-95",
                pressed ? "border-paper bg-paper text-char" : "border-paper/20 text-paper hover:border-paper",
              )}
            >
              {filter.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
