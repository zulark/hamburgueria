"use client";

import Image from "next/image";
import { menu } from "@/app/data/menu";
import { cart } from "@/app/lib/cart";
import { formatPrice } from "@/app/lib/format";
import { asset } from "@/app/lib/paths";
import type { CartLine } from "@/app/types/cart";
import type { CategoryId, MenuItem } from "@/app/types/menu";

const picks: { category: CategoryId; itemId: string }[] = [
  { category: "acompanhamentos", itemId: "batata-da-casa" },
  { category: "bebidas", itemId: "refrigerante" },
];

function categoryOf(line: CartLine) {
  return line.custom ? "burgers" : menu.find((item) => item.id === line.itemId)?.category;
}

export function ComboSuggestion({ lines }: { lines: CartLine[] }) {
  const categories = new Set(lines.map(categoryOf));
  if (!categories.has("burgers")) return null;

  const missing = picks
    .filter((pick) => !categories.has(pick.category))
    .map((pick) => menu.find((item) => item.id === pick.itemId))
    .filter((item): item is MenuItem => Boolean(item && !item.soldOut));
  if (missing.length === 0) return null;

  const total = missing.reduce((sum, item) => sum + item.price, 0);
  const names = missing.map((item) => item.name.toLowerCase()).join(" e ");

  const add = () => {
    missing.forEach((item) => cart.add({ itemId: item.id, quantity: 1, addonIds: [] }, item.name));
    cart.notify(`Foi pra brasa: ${names}`);
  };

  return (
    <div className="mt-4 rounded-2xl border-2 border-dashed border-char/15 p-4">
      <div className="flex items-center gap-4">
        <div className="flex shrink-0 -space-x-3">
          {missing.map(
            (item) =>
              item.photo && (
                <Image
                  key={item.id}
                  src={asset(item.photo)}
                  alt=""
                  width={640}
                  height={640}
                  sizes="3rem"
                  className="size-12 rounded-xl border-2 border-paper object-cover"
                />
              ),
          )}
        </div>
        <div className="min-w-0">
          <p className="font-bold leading-snug">{missing.length > 1 ? "Completa o lanche?" : "Só falta isso aqui"}</p>
          <p className="text-sm text-char/60">{missing.map((item) => item.name).join(" + ")}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={add}
        className="mt-3 flex w-full items-center justify-between gap-2 rounded-full bg-char px-5 py-2.5 text-sm font-bold text-paper transition hover:bg-ketchup active:scale-95"
      >
        <span>{missing.length > 1 ? "Adicionar os dois" : "Adicionar"}</span>
        <span className="tabular-nums">+ {formatPrice(total)}</span>
      </button>
    </div>
  );
}
