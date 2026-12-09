"use client";

import { useEffect, useRef } from "react";
import { Container } from "@/app/components/ui/Container";
import { cn } from "@/app/lib/cn";
import type { Category } from "@/app/types/menu";

interface CategoryTabsProps {
  categories: Category[];
  active: string;
}

export function CategoryTabs({ categories, active }: CategoryTabsProps) {
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const tab = list?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!list || !tab) return;
    list.scrollTo({ left: tab.offsetLeft - list.clientWidth / 2 + tab.clientWidth / 2, behavior: "smooth" });
  }, [active]);

  return (
    <nav aria-label="Categorias do cardápio" className="sticky top-16 z-30 border-b border-paper/10 bg-char">
      <Container>
        <ul ref={listRef} className="relative -mx-4 flex gap-2 overflow-x-auto px-4 py-3 sm:mx-0 sm:px-0">
          {categories.map((category) => {
            const isActive = category.id === active;
            return (
              <li key={category.id} data-id={category.id} className="shrink-0">
                <a
                  href={`#${category.id}`}
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "block rounded-full border px-4 py-2 text-sm font-semibold transition",
                    isActive
                      ? "border-mustard bg-mustard text-char"
                      : "border-paper/20 hover:border-mustard hover:text-mustard",
                  )}
                >
                  {category.name}
                </a>
              </li>
            );
          })}
        </ul>
      </Container>
    </nav>
  );
}
