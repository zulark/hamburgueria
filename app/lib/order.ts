import { addons, menu } from "@/app/data/menu";
import { burgerName, burgerPrice, describeLayers, findIngredient } from "@/app/lib/builder";
import { unitPrice } from "@/app/lib/pricing";
import type { CartLine } from "@/app/types/cart";

export const CUSTOM_ITEM_ID = "monte-o-seu";

export function describeLine(line: CartLine) {
  if (line.custom) {
    const bread = findIngredient(line.custom.bread)?.name ?? "";
    return {
      name: burgerName(line.custom.name),
      option: undefined,
      details: [`Pão ${bread.toLowerCase()}, de baixo pra cima: ${describeLayers(line.custom.layers)}`],
      unit: burgerPrice(line.custom),
    };
  }

  const item = menu.find((entry) => entry.id === line.itemId);
  if (!item) return null;
  const extras = line.addonIds.map((id) => addons.find((addon) => addon.id === id)?.name).filter(Boolean);
  return {
    name: item.name,
    option: line.option,
    details: extras.length ? [`+ ${extras.join(", ")}`] : [],
    unit: unitPrice(item, line.addonIds),
  };
}

export function lineTotal(line: CartLine) {
  return (describeLine(line)?.unit ?? 0) * line.quantity;
}

export function cartSummary(lines: CartLine[]) {
  return {
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    total: lines.reduce((sum, line) => sum + lineTotal(line), 0),
  };
}
