"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { addons } from "@/app/data/menu";
import { cn } from "@/app/lib/cn";
import { formatPrice } from "@/app/lib/format";
import { asset } from "@/app/lib/paths";
import { unitPrice } from "@/app/lib/pricing";
import type { CartLine } from "@/app/types/cart";
import type { MenuItem } from "@/app/types/menu";

interface ItemDialogProps {
  item: MenuItem | null;
  onClose: () => void;
  onAdd: (line: CartLine) => void;
}

export function ItemDialog({ item, onClose, onAdd }: ItemDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (item && !dialog.open) dialog.showModal();
    if (!item && dialog.open) dialog.close();
  }, [item]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      aria-labelledby="item-dialog-titulo"
      className="mt-auto w-full max-w-full overflow-hidden rounded-t-3xl bg-paper text-char backdrop:animate-fade-in backdrop:bg-char/70 open:flex open:animate-sheet-in open:flex-col sm:m-auto sm:max-w-lg sm:rounded-3xl"
    >
      {item && (
        <ItemForm
          key={item.id}
          item={item}
          onClose={onClose}
          onAdd={(line) => {
            onAdd(line);
            onClose();
          }}
        />
      )}
    </dialog>
  );
}

interface ItemFormProps {
  item: MenuItem;
  onClose: () => void;
  onAdd: (line: CartLine) => void;
}

function ItemForm({ item, onClose, onAdd }: ItemFormProps) {
  const [quantity, setQuantity] = useState(1);
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [option, setOption] = useState(item.options?.[0]);
  const [note, setNote] = useState("");

  const acceptsAddons = item.category === "smash";
  const total = unitPrice(item, addonIds) * quantity;

  const toggleAddon = (id: string) =>
    setAddonIds((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]));

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        onAdd({ itemId: item.id, quantity, addonIds, option, note: note.trim() || undefined });
      }}
    >
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className={cn("relative flex items-end justify-center bg-char px-6", item.image ? "pt-10" : "h-18")}>
          {item.image && (
            <Image
              src={asset(item.image.src)}
              alt=""
              width={item.image.width}
              height={item.image.height}
              sizes="20rem"
              className="h-44 w-auto -mb-6 sm:h-52"
            />
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full bg-paper/10 text-paper transition hover:bg-paper hover:text-char"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.5}>
              <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className={cn("flex flex-col gap-6 p-6", item.image && "pt-10")}>
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="item-dialog-titulo" className="font-display text-4xl uppercase leading-none">
                {item.name}
              </h2>
              <span className="font-display text-3xl text-ketchup">{formatPrice(item.price)}</span>
            </div>
            {item.description && <p className="mt-2 text-char/70">{item.description}</p>}
          </div>

          {item.options && (
            <fieldset>
              <legend className="font-bold">Sabor</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {item.options.map((value) => (
                  <label
                    key={value}
                    className={cn(
                      "cursor-pointer rounded-full border-2 px-4 py-2 text-sm font-semibold transition has-focus-visible:outline-2 has-focus-visible:outline-offset-2",
                      option === value ? "border-char bg-char text-paper" : "border-char/20 hover:border-char",
                    )}
                  >
                    <input
                      type="radio"
                      name="option"
                      value={value}
                      checked={option === value}
                      onChange={() => setOption(value)}
                      className="sr-only"
                    />
                    {value}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {acceptsAddons && (
            <fieldset>
              <legend className="font-bold">Adicionais</legend>
              <div className="mt-2 flex flex-col">
                {addons.map((addon) => (
                  <label
                    key={addon.id}
                    className="flex cursor-pointer items-center gap-3 border-b border-char/10 py-3 last:border-b-0"
                  >
                    <input
                      type="checkbox"
                      checked={addonIds.includes(addon.id)}
                      onChange={() => toggleAddon(addon.id)}
                      className="size-5 accent-ketchup"
                    />
                    <span className="flex-1">{addon.name}</span>
                    <span className="text-char/60">+ {formatPrice(addon.price)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <label className={cn("flex flex-col gap-2", item.soldOut && "hidden")}>
            <span className="font-bold">Observação</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={2}
              maxLength={140}
              placeholder="Sem cebola, molho à parte…"
              className="resize-none rounded-2xl border-2 border-char/15 bg-white px-4 py-3 placeholder:text-char/40 focus:border-char focus:outline-none"
            />
          </label>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3 border-t border-char/10 bg-paper p-4">
        {item.soldOut ? (
          <p className="flex-1 py-3 text-center font-semibold">Acabou por hoje. Volta amanhã cedo, digo, à noite.</p>
        ) : (
          <>
            <div className="flex items-center rounded-full border-2 border-char/15">
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                disabled={quantity === 1}
                aria-label="Diminuir quantidade"
                className="flex size-10 items-center justify-center text-xl font-bold disabled:opacity-30"
              >
                −
              </button>
              <span aria-live="polite" className="w-6 text-center font-bold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.min(20, value + 1))}
                aria-label="Aumentar quantidade"
                className="flex size-10 items-center justify-center text-xl font-bold"
              >
                +
              </button>
            </div>
            <button
              type="submit"
              className="flex flex-1 items-center justify-between gap-2 whitespace-nowrap rounded-full bg-ketchup px-5 py-3 font-bold text-paper transition hover:bg-char active:scale-95"
            >
              <span>Manda pra chapa</span>
              <span className="tabular-nums">{formatPrice(total)}</span>
            </button>
          </>
        )}
      </div>
    </form>
  );
}
