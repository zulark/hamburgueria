"use client";

import { useState } from "react";
import { findIngredient, type Layer } from "@/app/lib/builder";
import { cn } from "@/app/lib/cn";

const tones = {
  dark: {
    row: "border-paper/10 bg-char",
    muted: "text-paper/60",
    handle: "text-paper/40 hover:bg-paper/10 hover:text-paper",
    trash: "text-paper/50",
  },
  light: {
    row: "border-char/10 bg-paper",
    muted: "text-char/60",
    handle: "text-char/40 hover:bg-char/5 hover:text-char",
    trash: "text-char/50",
  },
};

interface LayerListProps {
  bread: string;
  layers: Layer[];
  onRemove: (uid: number) => void;
  onReorder: (uid: number, index: number) => void;
  headingId?: string;
  actions?: React.ReactNode;
  tone?: keyof typeof tones;
}

interface DragState {
  uid: number;
  from: number;
  startY: number;
  dy: number;
  height: number;
}

export function LayerList({ bread, layers, onRemove, onReorder, headingId, actions, tone = "dark" }: LayerListProps) {
  const t = tones[tone];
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
      <div className="flex items-center justify-between gap-4">
        <h3 id={headingId} className="font-display text-2xl">
          Na pilha
        </h3>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
      <ol className="mt-3 flex flex-col">
        <BreadRow label={`${breadName}, parte de cima`} color={breadColor} className={t.row} muted={t.muted} />
        {topDown.length === 0 && <li className={cn("py-3", t.muted)}>Só pão por enquanto. Escolhe uma carne.</li>}
        {topDown.map((layer, index) => {
          const ingredient = findIngredient(layer.id);
          if (!ingredient) return null;
          const dragging = drag?.uid === layer.uid;

          return (
            <li
              key={layer.uid}
              style={{ transform: `translateY(${dragging ? drag.dy : shiftFor(index)}px)` }}
              className={cn(
                "relative flex h-14 animate-fade-in items-center gap-3 border-b",
                t.row,
                dragging ? "z-10 rounded-2xl shadow-lg" : drag && "transition-transform duration-200",
              )}
            >
              <button
                type="button"
                aria-label={`Mover ${ingredient.name}. Use as setas pra subir ou descer`}
                className={cn(
                  "flex size-10 shrink-0 cursor-grab touch-none items-center justify-center rounded-full transition select-none active:cursor-grabbing",
                  t.handle,
                )}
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
              <button
                type="button"
                onClick={() => onRemove(layer.uid)}
                aria-label={`Tirar ${ingredient.name}`}
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-full transition hover:bg-ketchup hover:text-paper active:scale-90",
                  t.trash,
                )}
              >
                <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </li>
          );
        })}
        <BreadRow label={`${breadName}, parte de baixo`} color={breadColor} className={t.row} muted={t.muted} />
      </ol>
    </div>
  );
}

function BreadRow({ label, color, className, muted }: { label: string; color?: string; className: string; muted: string }) {
  return (
    <li className={cn("flex h-12 items-center gap-3 border-b pl-13", className, muted)}>
      <span aria-hidden className="h-3 w-6 rounded-full" style={{ backgroundColor: color }} />
      {label}
    </li>
  );
}
