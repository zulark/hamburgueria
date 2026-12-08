import { contact } from "@/app/data/site";
import type { CartState } from "@/app/lib/cart";
import { formatPrice } from "@/app/lib/format";
import { cartSummary, describeLine, lineTotal } from "@/app/lib/order";

const orderTypeLabel = {
  delivery: "Delivery",
  retirada: "Retirada no balcão",
  mesa: "Comer aqui",
};

export function buildOrderMessage({ lines, orderType, name, address, table }: CartState) {
  const items = lines.flatMap((line) => {
    const described = describeLine(line);
    if (!described) return [];
    const title = `${line.quantity}x ${described.name}${described.option ? ` (${described.option})` : ""}`;
    return [
      `${title}: ${formatPrice(lineTotal(line))}`,
      ...described.details.map((detail) => `   ${detail}`),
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
