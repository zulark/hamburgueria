"use client";

import { useEffect, useState } from "react";
import { ButtonLink } from "@/app/components/ui/Button";
import { CloseButton, Sheet } from "@/app/components/ui/Sheet";
import { cart, useCart, type CartState } from "@/app/lib/cart";
import { cn } from "@/app/lib/cn";
import { formatPrice } from "@/app/lib/format";
import { getOpenStatus } from "@/app/lib/hours";
import { cartSummary } from "@/app/lib/pricing";
import { buildOrderMessage, whatsappUrl } from "@/app/lib/whatsapp";
import type { OrderType } from "@/app/types/cart";
import { CartLineRow } from "./CartLineRow";

const orderTypes: { value: OrderType; label: string }[] = [
  { value: "delivery", label: "Delivery" },
  { value: "retirada", label: "Retirada" },
  { value: "mesa", label: "Comer aqui" },
];

const inputClass =
  "w-full rounded-2xl border-2 border-char/15 bg-white px-4 py-3 placeholder:text-char/40 focus:border-char focus:outline-none aria-invalid:border-ketchup";

export function CartDrawer() {
  const state = useCart();

  useEffect(() => {
    cart.applyTableFromUrl();
  }, []);

  return (
    <Sheet open={state.isOpen} onClose={cart.close} labelledBy="pedido-titulo" side="right">
      <CartContent state={state} />
    </Sheet>
  );
}

function CartContent({ state }: { state: CartState }) {
  const { lines, orderType, name, address, table } = state;
  const [submitted, setSubmitted] = useState(false);
  const { total } = cartSummary(lines);
  const status = getOpenStatus();

  const errors = {
    name: name.trim() ? null : "Pra quem é o pedido?",
    address: orderType === "delivery" && !address.trim() ? "Falta o endereço de entrega." : null,
    table: orderType === "mesa" && !table.trim() ? "Qual o número da mesa?" : null,
  };
  const hasErrors = Object.values(errors).some(Boolean);
  const showError = (field: keyof typeof errors) => (submitted ? errors[field] : null);

  const send = () => {
    setSubmitted(true);
    if (hasErrors) return;
    window.open(whatsappUrl(buildOrderMessage(state)), "_blank", "noopener,noreferrer");
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-char/10 px-6 py-4">
        <h2 id="pedido-titulo" className="font-display text-3xl uppercase">
          Seu pedido
        </h2>
        <div className="flex items-center gap-2">
          {lines.length > 0 && (
            <button type="button" onClick={cart.clear} className="px-2 text-sm font-semibold text-char/60 underline-offset-4 hover:underline">
              Limpar
            </button>
          )}
          <CloseButton onClick={cart.close} className="bg-char/5 hover:bg-char hover:text-paper" />
        </div>
      </header>

      {lines.length === 0 ? (
        <div className="flex flex-1 flex-col items-start justify-center gap-5 p-6">
          <p className="text-xl">Tá vazio aqui. A chapa tá quente, hein.</p>
          <ButtonLink href="/#cardapio" onClick={cart.close}>
            Ver cardápio
          </ButtonLink>
        </div>
      ) : (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto px-6">
            <ul>
              {lines.map((line) => (
                <CartLineRow key={line.key} line={line} />
              ))}
            </ul>

            <div className="flex flex-col gap-5 py-6">
              <fieldset>
                <legend className="font-bold">Como vai ser?</legend>
                <div className="mt-3 grid grid-cols-3 gap-1 rounded-full bg-char/5 p-1">
                  {orderTypes.map((type) => (
                    <label
                      key={type.value}
                      className={cn(
                        "cursor-pointer rounded-full py-2 text-center text-sm font-semibold transition has-focus-visible:outline-2",
                        orderType === type.value ? "bg-char text-paper" : "hover:bg-char/10",
                      )}
                    >
                      <input
                        type="radio"
                        name="orderType"
                        value={type.value}
                        checked={orderType === type.value}
                        onChange={() => cart.setOrderType(type.value)}
                        className="sr-only"
                      />
                      {type.label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <Field label="Seu nome" error={showError("name")}>
                <input
                  value={name}
                  onChange={(event) => cart.setField("name", event.target.value)}
                  autoComplete="name"
                  aria-invalid={Boolean(showError("name"))}
                  className={inputClass}
                />
              </Field>

              {orderType === "delivery" && (
                <Field label="Endereço" error={showError("address")}>
                  <textarea
                    value={address}
                    onChange={(event) => cart.setField("address", event.target.value)}
                    rows={2}
                    autoComplete="street-address"
                    placeholder="Rua, número, complemento"
                    aria-invalid={Boolean(showError("address"))}
                    className={cn(inputClass, "resize-none")}
                  />
                </Field>
              )}

              {orderType === "mesa" && (
                <Field label="Mesa" error={showError("table")}>
                  <input
                    value={table}
                    onChange={(event) => cart.setField("table", event.target.value.replace(/\D/g, "").slice(0, 3))}
                    inputMode="numeric"
                    placeholder="Número na plaquinha"
                    aria-invalid={Boolean(showError("table"))}
                    className={inputClass}
                  />
                </Field>
              )}

              {orderType === "retirada" && <p className="text-char/70">A gente avisa no WhatsApp quando estiver pronto.</p>}

              {!status.open && (
                <p className="rounded-2xl bg-mustard/30 px-4 py-3">
                  A chapa tá descansando. {status.label}. Dá pra mandar o pedido, a gente responde quando abrir.
                </p>
              )}
            </div>
          </div>

          <footer className="shrink-0 border-t border-char/10 bg-paper p-4">
            <div className="mb-3 flex items-baseline justify-between px-2">
              <span className="font-bold">Total</span>
              <span className="font-display text-3xl">{formatPrice(total)}</span>
            </div>
            <button
              type="button"
              onClick={send}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-ketchup px-6 py-4 font-bold text-paper transition hover:bg-char active:scale-95"
            >
              Enviar pelo WhatsApp
            </button>
            {submitted && hasErrors && (
              <p role="alert" className="mt-2 text-center text-sm font-semibold text-ketchup">
                Falta preencher o que está marcado ali em cima.
              </p>
            )}
          </footer>
        </>
      )}
    </div>
  );
}

function Field({ label, error, children }: { label: string; error: string | null; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="font-bold">{label}</span>
      {children}
      {error && <span className="text-sm font-semibold text-ketchup">{error}</span>}
    </label>
  );
}
