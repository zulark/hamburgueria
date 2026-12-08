"use client";

import { useState } from "react";
import { findIngredient, type Layer } from "@/app/lib/builder";
import { cn } from "@/app/lib/cn";

interface LayerListProps {
  bread: string;
  layers: Layer[];
  onQuantity: (uid: number, quantity: number) => void;
  onReorder: (uid: number, index: number) => void;
}

interface DragState {
  uid: number;
  from: number;
  startY: number;
  dy: number;
  height: number;
}

const stepButton = "flex size-8 items-center justify-center rounded-full transition hover:bg-char hover:text-paper active:scale-90";

export function LayerList({ bread, layers, onQuantity, onReorder }: LayerListProps) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const breadName = findIngredient(bread)?.name ?? "";
  const breadColor = findIngredient(bread)?.color;
  const topDown = [...layers].reverse();
  const last = topDown.length - 1;
  const over = drag ? Math.max(0, Math.min(last, drag.from + Math.round(drag.dy / drag.height))) : -1;

  const moveTo = (uid: number, topDownIndex: number) => onReorder(uid, last - topDownIndex);

  const shiftFor = (index: number) => {
    if (!drag || index === drag.from) return 0;
    if (drag.from < over && index > drag.from && index <= over) return -drag.height;
    if (drag.from > over && index >= over && index < drag.from) return drag.height;
    return 0;
  };

  return (
    <div>
      <h3 className="font-display text-2xl uppercase">Na pilha</h3>
      <ol className="mt-3 flex flex-col">
        <BreadRow label={`${breadName}, parte de cima`} color={breadColor} />
        {topDown.length === 0 && <li className="py-3 text-char/60">Só pão por enquanto. Escolhe uma carne.</li>}
        {topDown.map((layer, index) => {
          const ingredient = findIngredient(layer.id);
          if (!ingredient) return null;
          const dragging = drag?.uid === layer.uid;

          return (
            <li
              key={layer.uid}
              style={{ transform: `translateY(${dragging ? drag.dy : shiftFor(index)}px)` }}
              className={cn(
                "relative flex h-14 animate-fade-in items-center gap-3 border-b border-char/10 bg-paper",
                dragging ? "z-10 rounded-2xl shadow-lg" : drag && "transition-transform duration-200",
              )}
            >
              <button
                type="button"
                aria-label={`Mover ${ingredient.name}. Use as setas pra subir ou descer`}
                className="flex size-10 shrink-0 cursor-grab touch-none items-center justify-center rounded-full text-char/40 transition select-none hover:bg-char/5 hover:text-char active:cursor-grabbing"
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  const row = event.currentTarget.parentElement;
                  setDrag({ uid: layer.uid, from: index, startY: event.clientY, dy: 0, height: row?.offsetHeight ?? 56 });
                }}
                onPointerMove={(event) => {
                  if (drag?.uid === layer.uid) setDrag({ ...drag, dy: event.clientY - drag.startY });
                }}
                onPointerUp={() => {
                  if (drag?.uid === layer.uid && over !== drag.from) moveTo(layer.uid, over);
                  setDrag(null);
                }}
                onPointerCancel={() => setDrag(null)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowUp" && index > 0) {
                    event.preventDefault();
                    moveTo(layer.uid, index - 1);
                  }
                  if (event.key === "ArrowDown" && index < last) {
                    event.preventDefault();
                    moveTo(layer.uid, index + 1);
                  }
                }}
              >
                <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="currentColor">
                  {[7, 12, 17].flatMap((y) => [9, 15].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r={1.6} />))}
                </svg>
              </button>
              <span aria-hidden className="h-3 w-6 shrink-0 rounded-full" style={{ backgroundColor: ingredient.color }} />
              <span className="min-w-0 flex-1 truncate font-semibold">{ingredient.name}</span>
              <div className="flex items-center rounded-full border-2 border-char/15">
                <button
                  type="button"
                  onClick={() => onQuantity(layer.uid, layer.quantity - 1)}
                  aria-label={layer.quantity === 1 ? `Tirar ${ingredient.name}` : `Diminuir ${ingredient.name}`}
                  className={stepButton}
                >
                  {layer.quantity === 1 ? (
                    <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2}>
                      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    "−"
                  )}
                </button>
                <span key={layer.quantity} className="w-5 animate-pop text-center text-sm font-bold tabular-nums">
                  {layer.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => onQuantity(layer.uid, layer.quantity + 1)}
                  aria-label={`Aumentar ${ingredient.name}`}
                  className={stepButton}
                >
                  +
                </button>
              </div>
            </li>
          );
        })}
        <BreadRow label={`${breadName}, parte de baixo`} color={breadColor} />
      </ol>
    </div>
  );
}

function BreadRow({ label, color }: { label: string; color?: string }) {
  return (
    <li className="flex h-12 items-center gap-3 border-b border-char/10 pl-13 text-char/60">
      <span aria-hidden className="h-3 w-6 rounded-full" style={{ backgroundColor: color }} />
      {label}
    </li>
  );
}
