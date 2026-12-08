"use client";

import { useState } from "react";
import { EXTRA_SAUCE_PRICE, ingredientGroups, ingredients } from "@/app/data/builder";
import { cn } from "@/app/lib/cn";
import { formatPrice } from "@/app/lib/format";
import type { IngredientGroupId } from "@/app/types/builder";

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
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden">
        {ingredientGroups.map((group) => (
          <button
            key={group.id}
            type="button"
            onClick={() => setActive(group.id)}
            aria-pressed={active === group.id}
            className={cn(
              "shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition",
              active === group.id ? "bg-char text-paper" : "bg-char/5 hover:bg-char/10",
            )}
          >
            {group.label}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-6 lg:mt-0">
        {ingredientGroups.map((group) => {
          const options = ingredients.filter((ingredient) => ingredient.group === group.id);
          return (
            <fieldset key={group.id} className={cn(active === group.id ? "block" : "hidden", "lg:block")}>
              <legend className="flex w-full items-baseline justify-between gap-4">
                <span className="font-display text-2xl uppercase">{group.label}</span>
                <span className="text-sm text-char/60">{group.hint}</span>
              </legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {options.map((ingredient) => {
                  const isBread = group.id === "pao";
                  const count = layers.filter((id) => id === ingredient.id).length;
                  const selected = isBread ? bread === ingredient.id : count > 0;
                  const price = group.id === "molho" ? (hasSauce ? EXTRA_SAUCE_PRICE : 0) : ingredient.price;

                  const priceLabel = price === 0 ? "grátis" : formatPrice(price);

                  return (
                    <div
                      key={ingredient.id}
                      className={cn(
                        "flex h-11 items-center rounded-full border-2 text-sm font-semibold transition",
                        selected ? "border-char bg-char text-paper" : "border-char/15 hover:border-char",
                      )}
                    >
                      {!isBread && count > 0 && (
                        <button
                          type="button"
                          onClick={() => onRemove(ingredient.id)}
                          aria-label={`Tirar um ${ingredient.name}`}
                          className="ml-1 flex size-8 animate-pop items-center justify-center rounded-full text-lg leading-none transition hover:bg-paper hover:text-char active:scale-90"
                        >
                          −
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => (isBread ? onBread(ingredient.id) : onAdd(ingredient.id))}
                        aria-pressed={isBread ? selected : undefined}
                        aria-label={isBread ? undefined : `Adicionar ${ingredient.name}${count ? `, ${count} na pilha` : ""}`}
                        className="flex h-full items-center gap-2 rounded-full pl-2 pr-4 active:scale-95"
                      >
                        <span aria-hidden className="size-5 shrink-0 rounded-full border-2 border-current" style={{ backgroundColor: ingredient.color }} />
                        {ingredient.name}
                        {!isBread && count > 0 ? (
                          <span key={count} className="flex size-6 animate-pop items-center justify-center rounded-full bg-mustard text-xs font-bold text-char">
                            {count}
                          </span>
                        ) : (
                          <span className={cn("font-normal", selected ? "text-paper/70" : "text-char/50")}>{priceLabel}</span>
                        )}
                        {!isBread && (
                          <span aria-hidden className="text-lg leading-none">
                            +
                          </span>
                        )}
                      </button>
                    </div>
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
