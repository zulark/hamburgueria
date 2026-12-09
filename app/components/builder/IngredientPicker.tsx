"use client";

import { useState } from "react";
import { chipStyles } from "@/app/components/ui/Chip";
import { EXTRA_SAUCE_PRICE, ingredientGroups, ingredients } from "@/app/data/builder";
import { cn } from "@/app/lib/cn";
import { formatPrice } from "@/app/lib/format";
import type { Ingredient, IngredientGroupId } from "@/app/types/builder";

interface IngredientPickerProps {
  bread: string;
  layers: string[];
  onBread: (id: string) => void;
  onAdd: (id: string) => void;
  onRemove: (id: string) => void;
}

export function IngredientPicker({ bread, layers, onBread, onAdd, onRemove }: IngredientPickerProps) {
  const [active, setActive] = useState<IngredientGroupId>("carne");
  const hasSauce = layers.some((id) => ingredients.find((ingredient) => ingredient.id === id)?.group === "molho");

  return (
    <div>
      <div className="sticky top-[calc(4rem_+_var(--stage))] z-10 -mx-4 flex gap-2 overflow-x-auto bg-char px-4 py-3 sm:-mx-6 sm:px-6 lg:hidden">
        {ingredientGroups.map((group) => (
          <button
            key={group.id}
            type="button"
            onClick={() => setActive(group.id)}
            aria-pressed={active === group.id}
            className={chipStyles(active === group.id)}
          >
            {group.label}
          </button>
        ))}
      </div>

      <div className="mt-1 flex flex-col gap-8 lg:mt-0">
        {ingredientGroups.map((group) => {
          const options = ingredients.filter((ingredient) => ingredient.group === group.id);
          return (
            <fieldset key={group.id} className={cn(active === group.id ? "block" : "hidden", "lg:block")}>
              <legend className="flex w-full items-baseline justify-between gap-4">
                <span className="font-display text-2xl max-lg:sr-only">{group.label}</span>
                <span className="text-sm text-paper/60">{group.hint}</span>
              </legend>
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {options.map((ingredient) => {
                  const isBread = group.id === "pao";
                  const price = group.id === "molho" ? (hasSauce ? EXTRA_SAUCE_PRICE : 0) : ingredient.price;
                  return isBread ? (
                    <Tile
                      key={ingredient.id}
                      ingredient={ingredient}
                      price={price}
                      selected={bread === ingredient.id}
                      onClick={() => onBread(ingredient.id)}
                    />
                  ) : (
                    <Tile
                      key={ingredient.id}
                      ingredient={ingredient}
                      price={price}
                      count={layers.filter((id) => id === ingredient.id).length}
                      onClick={() => onAdd(ingredient.id)}
                      onRemove={() => onRemove(ingredient.id)}
                    />
                  );
                })}
              </div>
            </fieldset>
          );
        })}
      </div>
    </div>
  );
}

interface TileProps {
  ingredient: Ingredient;
  price: number;
  onClick: () => void;
  selected?: boolean;
  count?: number;
  onRemove?: () => void;
}

function Tile({ ingredient, price, onClick, selected, count = 0, onRemove }: TileProps) {
  const isCounter = onRemove !== undefined;
  const on = isCounter ? count > 0 : selected;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onClick}
        aria-pressed={isCounter ? undefined : selected}
        aria-label={isCounter ? `Adicionar ${ingredient.name}${count ? `, ${count} na pilha` : ""}` : undefined}
        className={cn(
          "flex size-full min-h-28 flex-col items-start rounded-2xl border p-3 text-left transition active:scale-95",
          on ? "border-mustard bg-mustard/10" : "border-paper/15 bg-paper/5 hover:border-paper/40",
        )}
      >
        <span aria-hidden className="flex w-full items-start justify-between">
          <span className="size-6 rounded-full border-2 border-paper/30" style={{ backgroundColor: ingredient.color }} />
          {!isCounter && selected && (
            <span className="flex size-6 animate-pop items-center justify-center rounded-full bg-mustard text-char">
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={3}>
                <path d="m5 12 5 5 9-10" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          )}
        </span>
        <span className="mt-auto pt-3 text-sm font-semibold leading-tight">{ingredient.name}</span>
        <span className="mt-1 font-display text-lg leading-none text-mustard">{price === 0 ? "grátis" : formatPrice(price)}</span>
      </button>
      {isCounter && count > 0 && (
        <div className="absolute right-2 top-2 flex h-8 animate-pop items-center rounded-full bg-mustard text-char">
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Tirar um ${ingredient.name}`}
            className="flex size-8 items-center justify-center rounded-full text-lg font-bold leading-none transition hover:bg-char hover:text-paper active:scale-90"
          >
            −
          </button>
          <span key={count} aria-hidden className="animate-pop pr-3 text-sm font-bold tabular-nums">
            {count}
          </span>
        </div>
      )}
    </div>
  );
}
