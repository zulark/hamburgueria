import { addons } from "@/app/data/menu";
import type { MenuItem } from "@/app/types/menu";

export function unitPrice(item: MenuItem, addonIds: string[]) {
  return addonIds.reduce((sum, id) => sum + (addons.find((addon) => addon.id === id)?.price ?? 0), item.price);
}
