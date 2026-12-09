import { useSyncExternalStore } from "react";
import type { CartEntry, CartLine, OrderType } from "@/app/types/cart";

const STORAGE_KEY = "brasa41:pedido";
const MAX_QUANTITY = 20;

export interface CartState {
  lines: CartEntry[];
  orderType: OrderType;
  name: string;
  address: string;
  table: string;
  isOpen: boolean;
  toast: { id: number; text: string } | null;
}

const empty: CartState = {
  lines: [],
  orderType: "delivery",
  name: "",
  address: "",
  table: "",
  isOpen: false,
  toast: null,
};

let state: CartState | null = null;
let toastTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function load(): CartState {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (!saved || !Array.isArray(saved.lines)) return empty;
    return { ...empty, lines: saved.lines, name: saved.name ?? "", address: saved.address ?? "" };
  } catch {
    return empty;
  }
}

function save({ lines, name, address }: CartState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ lines, name, address }));
  } catch {
    return;
  }
}

function getSnapshot() {
  state ??= load();
  return state;
}

function getServerSnapshot() {
  return empty;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function update(patch: Partial<CartState>) {
  state = { ...getSnapshot(), ...patch };
  save(state);
  listeners.forEach((listener) => listener());
}

function lineKey(line: CartLine) {
  const custom = line.custom ? [line.custom.name.trim(), line.custom.bread, ...line.custom.layers].join(",") : "";
  return [line.itemId, [...line.addonIds].sort().join(","), line.option ?? "", line.note ?? "", custom].join("|");
}

export const cart = {
  add(line: CartLine, label: string) {
    const key = lineKey(line);
    const lines = getSnapshot().lines;
    const exists = lines.some((entry) => entry.key === key);
    update({
      lines: exists
        ? lines.map((entry) =>
            entry.key === key ? { ...entry, quantity: Math.min(MAX_QUANTITY, entry.quantity + line.quantity) } : entry,
          )
        : [...lines, { ...line, key }],
    });
    cart.notify(`Foi pra brasa: ${line.quantity}x ${label}`);
  },
  setQuantity(key: string, quantity: number) {
    const lines = getSnapshot().lines;
    update({
      lines:
        quantity <= 0
          ? lines.filter((entry) => entry.key !== key)
          : lines.map((entry) => (entry.key === key ? { ...entry, quantity: Math.min(MAX_QUANTITY, quantity) } : entry)),
    });
  },
  clear() {
    update({ lines: [] });
  },
  setOrderType(orderType: OrderType) {
    update({ orderType });
  },
  setField(field: "name" | "address" | "table", value: string) {
    update({ [field]: value });
  },
  open() {
    update({ isOpen: true });
  },
  close() {
    update({ isOpen: false });
  },
  notify(text: string) {
    clearTimeout(toastTimer);
    update({ toast: { id: Date.now(), text } });
    toastTimer = setTimeout(() => update({ toast: null }), 2500);
  },
  applyTableFromUrl() {
    const table = new URLSearchParams(window.location.search).get("mesa");
    if (table && /^\d{1,3}$/.test(table)) update({ orderType: "mesa", table });
  },
};

export function useCart() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
