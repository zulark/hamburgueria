import { addons } from "@/app/data/menu";
import type { MenuItem } from "@/app/types/menu";

export function unitPrice(item: MenuItem, addonIds: string[]) {
  return addonIds.reduce((sum, id) => sum + (addons.find((addon) => addon.id === id)?.price ?? 0), item.price);
}

export function countLabel(count: number) {
  return `${count} ${count === 1 ? "item" : "itens"}`;
}
