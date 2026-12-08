"use client";

import { Button, ButtonLink } from "@/app/components/ui/Button";
import { Container } from "@/app/components/ui/Container";
import { cart, useCart } from "@/app/lib/cart";
import { formatPrice } from "@/app/lib/format";
import { cartSummary } from "@/app/lib/order";
import { countLabel } from "@/app/lib/pricing";

export function OrderBar() {
  const { lines, orderType, table } = useCart();
  const { count, total } = cartSummary(lines);
  const tableLabel = orderType === "mesa" && table ? `Mesa ${table}` : null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-paper/10 bg-char py-3 text-paper md:hidden">
      <Container className="flex items-center justify-between gap-4">
        {count === 0 ? (
          <>
            <p className="text-sm text-paper/80">{tableLabel ? `${tableLabel}. Bora pedir?` : "Tá vazio aqui. A chapa tá quente, hein."}</p>
            <ButtonLink href="/#cardapio" variant="mustard" className="shrink-0 px-5 py-2.5 text-sm">
              Ver cardápio
            </ButtonLink>
          </>
        ) : (
          <>
            <p className="flex flex-col leading-tight">
              <span className="text-sm text-paper/70">
                {countLabel(count)}
                {tableLabel && `, ${tableLabel.toLowerCase()}`}
              </span>
              <span key={total} className="animate-pop font-display text-2xl text-mustard">
                {formatPrice(total)}
              </span>
            </p>
            <Button variant="mustard" onClick={cart.open} className="shrink-0 px-5 py-2.5 text-sm">
              Ver pedido
            </Button>
          </>
        )}
      </Container>
    </div>
  );
}
