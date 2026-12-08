import { addons, menu } from "@/app/data/menu";
import type { CartLine } from "@/app/types/cart";
import type { MenuItem } from "@/app/types/menu";

export function unitPrice(item: MenuItem, addonIds: string[]) {
  return addonIds.reduce((sum, id) => sum + (addons.find((addon) => addon.id === id)?.price ?? 0), item.price);
}

export function lineTotal(line: CartLine) {
  const item = menu.find((entry) => entry.id === line.itemId);
  return item ? unitPrice(item, line.addonIds) * line.quantity : 0;
}

export function cartSummary(lines: CartLine[]) {
  return {
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    total: lines.reduce((sum, line) => sum + lineTotal(line), 0),
  };
}

export function countLabel(count: number) {
  return `${count} ${count === 1 ? "item" : "itens"}`;
}
