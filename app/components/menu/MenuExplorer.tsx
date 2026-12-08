"use client";

import { useMemo, useState } from "react";
import { Container } from "@/app/components/ui/Container";
import { categories, menu } from "@/app/data/menu";
import { matchesItem } from "@/app/lib/search";
import type { CartLine } from "@/app/types/cart";
import type { MenuItem, Tag } from "@/app/types/menu";
import { BurgerCard } from "./BurgerCard";
import { CategoryTabs } from "./CategoryTabs";
import { DishOfTheDay } from "./DishOfTheDay";
import { ItemDialog } from "./ItemDialog";
import { MenuFilters } from "./MenuFilters";
import { MenuList } from "./MenuList";
import { useActiveCategory } from "./useActiveCategory";

const dishOfTheDay = menu.find((item) => item.dishOfTheDay && !item.soldOut);

interface MenuExplorerProps {
  onAdd?: (line: CartLine) => void;
}

export function MenuExplorer({ onAdd = () => {} }: MenuExplorerProps) {
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<Tag | null>(null);
  const [selected, setSelected] = useState<MenuItem | null>(null);

  const groups = useMemo(
    () =>
      categories
        .map((category) => ({
          category,
          items: menu.filter((item) => item.category === category.id && matchesItem(item, query, tag)),
        }))
        .filter((group) => group.items.length > 0),
    [query, tag],
  );

  const visibleCategories = groups.map((group) => group.category);
  const active = useActiveCategory(
    visibleCategories.map((category) => category.id),
    140,
  );

  const burgers = groups.find((group) => group.category.id === "smash");
  const extras = groups.filter((group) => group.category.id !== "smash");
  const isFiltering = query.trim() !== "" || tag !== null;

  return (
    <>
      {visibleCategories.length > 0 && <CategoryTabs categories={visibleCategories} active={active} />}

      <Container className="pb-24 pt-10">
        <MenuFilters query={query} tag={tag} onQueryChange={setQuery} onTagChange={setTag} />

        {!isFiltering && dishOfTheDay && (
          <div className="mt-12">
            <DishOfTheDay item={dishOfTheDay} onSelect={setSelected} />
          </div>
        )}

        {groups.length === 0 && (
          <div className="mt-16 flex flex-col items-start gap-4">
            <p className="text-xl">Nada com esse nome na chapa.</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setTag(null);
              }}
              className="rounded-full border-2 border-paper px-5 py-2.5 font-bold transition hover:bg-paper hover:text-char"
            >
              Limpar busca
            </button>
          </div>
        )}

        {burgers && (
          <div id="smash" className="mt-16 scroll-mt-32">
            <h2 className="font-display text-4xl uppercase sm:text-5xl">{burgers.category.name}</h2>
            <ul className="mt-10 grid gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
              {burgers.items.map((item) => (
                <BurgerCard key={item.id} item={item} onSelect={setSelected} />
              ))}
            </ul>
          </div>
        )}

        {extras.length > 0 && (
          <div className="mt-24 grid gap-14 md:grid-cols-3 md:gap-10">
            {extras.map((group) => (
              <MenuList
                key={group.category.id}
                id={group.category.id}
                title={group.category.name}
                items={group.items}
                onSelect={setSelected}
              />
            ))}
          </div>
        )}
      </Container>

      <ItemDialog item={selected} onClose={() => setSelected(null)} onAdd={onAdd} />
    </>
  );
}
