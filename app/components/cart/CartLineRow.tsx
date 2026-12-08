"use client";

import { addons, menu } from "@/app/data/menu";
import { cart } from "@/app/lib/cart";
import { formatPrice } from "@/app/lib/format";
import { lineTotal } from "@/app/lib/pricing";
import type { CartEntry } from "@/app/types/cart";

export function CartLineRow({ line }: { line: CartEntry }) {
  const item = menu.find((entry) => entry.id === line.itemId);
  if (!item) return null;

  const extras = line.addonIds.map((id) => addons.find((addon) => addon.id === id)?.name).filter(Boolean);

  return (
    <li className="flex gap-4 border-b border-char/10 py-4">
      <div className="min-w-0 flex-1">
        <p className="font-bold">
          {item.name}
          {line.option && <span className="font-normal text-char/60"> ({line.option})</span>}
        </p>
        {extras.length > 0 && <p className="text-sm text-char/60">+ {extras.join(", ")}</p>}
        {line.note && <p className="text-sm italic text-char/60">“{line.note}”</p>}
        <div className="mt-3 flex items-center rounded-full border-2 border-char/15 self-start w-fit">
          <button
            type="button"
            onClick={() => cart.setQuantity(line.key, line.quantity - 1)}
            aria-label={line.quantity === 1 ? `Remover ${item.name}` : `Diminuir ${item.name}`}
            className="flex size-9 items-center justify-center text-lg font-bold"
          >
            {line.quantity === 1 ? (
              <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              "−"
            )}
          </button>
          <span className="w-6 text-center text-sm font-bold tabular-nums">{line.quantity}</span>
          <button
            type="button"
            onClick={() => cart.setQuantity(line.key, line.quantity + 1)}
            disabled={line.quantity >= 20}
            aria-label={`Aumentar ${item.name}`}
            className="flex size-9 items-center justify-center text-lg font-bold disabled:opacity-30"
          >
            +
          </button>
        </div>
      </div>
      <p className="font-display text-xl">{formatPrice(lineTotal(line))}</p>
    </li>
  );
}
