"use client";

import { cart, useCart } from "@/app/lib/cart";
import { cartSummary } from "@/app/lib/order";
import { countLabel } from "@/app/lib/pricing";

export function CartButton() {
  const { lines } = useCart();
  const { count } = cartSummary(lines);

  return (
    <button
      type="button"
      onClick={cart.open}
      aria-label={`Abrir pedido, ${countLabel(count)}`}
      className="relative flex size-10 items-center justify-center rounded-full bg-mustard text-char transition hover:bg-paper active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mustard"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2}>
        <path d="M6 8h12l-1 12H7L6 8Z" strokeLinejoin="round" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" strokeLinecap="round" />
      </svg>
      {count > 0 && (
        <span
          key={count}
          className="absolute -right-1 -top-1 flex size-5 animate-pop items-center justify-center rounded-full bg-ketchup text-xs font-bold text-paper"
        >
          {count}
        </span>
      )}
    </button>
  );
}
