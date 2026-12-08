import { addons, menu } from "@/app/data/menu";
import { contact } from "@/app/data/site";
import type { CartState } from "@/app/lib/cart";
import { formatPrice } from "@/app/lib/format";
import { cartSummary, lineTotal } from "@/app/lib/pricing";

const orderTypeLabel = {
  delivery: "Delivery",
  retirada: "Retirada no balcão",
  mesa: "Comer aqui",
};

export function buildOrderMessage({ lines, orderType, name, address, table }: CartState) {
  const items = lines.flatMap((line) => {
    const item = menu.find((entry) => entry.id === line.itemId);
    if (!item) return [];
    const title = `${line.quantity}x ${item.name}${line.option ? ` (${line.option})` : ""}`;
    const extras = line.addonIds.map((id) => addons.find((addon) => addon.id === id)?.name).filter(Boolean);
    return [
      `${title}: ${formatPrice(lineTotal(line))}`,
      ...(extras.length ? [`   + ${extras.join(", ")}`] : []),
      ...(line.note ? [`   Obs: ${line.note}`] : []),
    ];
  });

  const where =
    orderType === "delivery"
      ? [`Endereço: ${address.trim()}`]
      : orderType === "mesa"
        ? [`Mesa: ${table.trim()}`]
        : [];

  return [
    "*Pedido CHAPA 47*",
    "",
    `Nome: ${name.trim()}`,
    `Tipo: ${orderTypeLabel[orderType]}`,
    ...where,
    "",
    ...items,
    "",
    `*Total: ${formatPrice(cartSummary(lines).total)}*`,
    ...(orderType === "delivery" ? ["Taxa de entrega a combinar."] : []),
  ].join("\n");
}

export function whatsappUrl(message: string) {
  return `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(message)}`;
}
