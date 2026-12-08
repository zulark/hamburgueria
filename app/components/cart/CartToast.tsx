"use client";

import { useCart } from "@/app/lib/cart";

export function CartToast() {
  const { toast } = useCart();

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 md:bottom-8">
      {toast && (
        <p key={toast.id} className="animate-sheet-in rounded-full bg-paper px-5 py-3 font-semibold text-char shadow-lg">
          {toast.text}
        </p>
      )}
    </div>
  );
}
