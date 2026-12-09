"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { Button } from "@/app/components/ui/Button";
import { Embers } from "@/app/components/ui/Embers";
import { inputStyles } from "@/app/components/ui/field";
import { CloseButton, Sheet } from "@/app/components/ui/Sheet";
import { defaultBurger } from "@/app/data/builder";
import {
  builderReducer,
  burgerName,
  burgerPrice,
  describeLayers,
  findIngredient,
  initBuilder,
  layerIds,
  orderBlocker,
} from "@/app/lib/builder";
import { burgerLink, onOpenInBuilder, takeBurgerFromUrl } from "@/app/lib/burgerLink";
import { cart } from "@/app/lib/cart";
import { cn } from "@/app/lib/cn";
import { formatPrice } from "@/app/lib/format";
import { CUSTOM_ITEM_ID } from "@/app/lib/order";
import { BurgerStage } from "./BurgerStage";
import { IngredientPicker } from "./IngredientPicker";
import { LayerList } from "./LayerList";

type Panel = "pilha" | "pedido" | null;

export function Builder() {
  const [state, dispatch] = useReducer(builderReducer, defaultBurger, initBuilder);
  const [panel, setPanel] = useState<Panel>(null);
  const [inView, setInView] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const ids = layerIds(state.layers);
  const total = burgerPrice({ bread: state.bread, layers: ids });
  const blocker = orderBlocker(ids);
  const message = state.warning ?? blocker;

  useEffect(() => {
    const element = rootRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: "-40% 0px -40% 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const shared = takeBurgerFromUrl();
    if (shared) {
      dispatch({ type: "reset", burger: shared });
      dispatch({ type: "name", value: shared.name });
    }
    return onOpenInBuilder((recipe) => dispatch({ type: "reset", burger: recipe }));
  }, []);

  const share = async () => {
    const name = burgerName(state.name);
    const url = burgerLink({ name: state.name, bread: state.bread, layers: ids });
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: `${name} · BRASA 41`, text: "Olha o lanche que eu montei:", url });
      } catch {
        return;
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      cart.notify("Link copiado. Manda pra quem quiser.");
    } catch {
      cart.notify("Não deu pra copiar o link.");
    }
  };

  const reset = () => dispatch({ type: "reset", burger: defaultBurger });

  const send = () => {
    if (blocker) return;
    const custom = { name: state.name.trim(), bread: state.bread, layers: ids };
    cart.add({ itemId: CUSTOM_ITEM_ID, quantity: 1, addonIds: [], custom }, burgerName(custom.name));
    setPanel(null);
  };

  const summary = (
    <Summary total={total} message={message} disabled={Boolean(blocker)} onOrder={() => setPanel("pedido")} />
  );

  return (
    <div ref={rootRef} className="grid grid-cols-1 gap-x-12 [--stage:max(15rem,38svh)] sm:[--stage:24rem] lg:grid-cols-2">
      <div className="sticky top-16 z-20 -mx-4 h-(--stage) bg-char sm:-mx-6 lg:mx-0 lg:h-160 lg:self-start">
        <div className="relative isolate size-full overflow-clip">
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-[radial-gradient(closest-side_at_50%_62%,rgb(255_122_26/0.26),transparent)]"
          />
          <Embers className="-z-10" />
          <BurgerStage bread={state.bread} layers={state.layers} />
          <button
            type="button"
            onClick={share}
            className="absolute left-4 top-3 flex items-center gap-2 rounded-full border border-paper/20 bg-char/70 px-4 py-2 text-sm font-semibold backdrop-blur-sm transition hover:border-mustard hover:text-mustard active:scale-95 sm:left-6"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Compartilhar
          </button>
          <button
            type="button"
            onClick={() => setPanel("pilha")}
            className="absolute bottom-3 left-4 flex items-center gap-2 rounded-full border border-paper/20 bg-char/70 px-4 py-2 text-sm font-semibold backdrop-blur-sm transition hover:border-mustard hover:text-mustard active:scale-95 sm:left-6 lg:hidden"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
            </svg>
            Ajustar ordem
          </button>
          <div className="absolute inset-x-6 bottom-6 hidden items-center justify-between gap-4 rounded-full border border-paper/15 bg-char/80 py-2 pl-6 pr-2 backdrop-blur-sm lg:flex">
            {summary}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-8 pb-12 pt-6 lg:py-16">
        <div>
          <h2 id="monte-o-seu-titulo" className="font-display text-6xl leading-none sm:text-7xl">
            Monte o seu
          </h2>
          <p className="mt-3 text-lg text-paper/70">Escolhe o pão e empilha o resto. A ordem da pilha é a ordem da mordida.</p>
        </div>

        <IngredientPicker
          bread={state.bread}
          layers={ids}
          onBread={(id) => dispatch({ type: "bread", id })}
          onAdd={(id) => dispatch({ type: "add", id })}
          onRemove={(id) => dispatch({ type: "decrement", id })}
        />

        <div className="hidden lg:block">
          <LayerList
            bread={state.bread}
            layers={state.layers}
            onRemove={(uid) => dispatch({ type: "remove", uid })}
            onReorder={(uid, index) => dispatch({ type: "reorder", uid, index })}
            actions={
              <button
                type="button"
                onClick={reset}
                className="text-sm font-semibold text-paper/60 underline-offset-4 hover:text-paper hover:underline"
              >
                Recomeçar
              </button>
            }
          />
        </div>
      </div>

      <div
        inert={!inView}
        className={cn(
          "fixed inset-x-0 bottom-0 z-41 flex items-center justify-between gap-4 border-t border-paper/10 bg-char px-4 py-3 transition-transform duration-300 sm:px-6 lg:hidden",
          !inView && "translate-y-full",
        )}
      >
        {summary}
      </div>

      <Sheet open={panel === "pilha"} onClose={() => setPanel(null)} labelledBy="pilha-titulo">
        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          <LayerList
            tone="light"
            headingId="pilha-titulo"
            bread={state.bread}
            layers={state.layers}
            onRemove={(uid) => dispatch({ type: "remove", uid })}
            onReorder={(uid, index) => dispatch({ type: "reorder", uid, index })}
            actions={
              <>
                <button type="button" onClick={reset} className="px-2 text-sm font-semibold text-char/60 underline-offset-4 hover:underline">
                  Recomeçar
                </button>
                <CloseButton onClick={() => setPanel(null)} className="bg-char/5 hover:bg-char hover:text-paper" />
              </>
            }
          />
        </div>
      </Sheet>

      <Sheet open={panel === "pedido"} onClose={() => setPanel(null)} labelledBy="lanche-titulo">
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <header className="flex shrink-0 items-center justify-between gap-4 border-b border-char/10 px-6 py-4">
            <h2 id="lanche-titulo" className="font-display text-3xl">
              Seu lanche
            </h2>
            <CloseButton onClick={() => setPanel(null)} className="bg-char/5 hover:bg-char hover:text-paper" />
          </header>
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-6">
            <p className="text-char/70">
              Pão {findIngredient(state.bread)?.name.toLowerCase()}, de baixo pra cima: {describeLayers(ids)}.
            </p>
            <label className="flex flex-col gap-2">
              <span className="font-bold">Dá um nome?</span>
              <input
                value={state.name}
                onChange={(event) => dispatch({ type: "name", value: event.target.value })}
                maxLength={40}
                placeholder={burgerName("")}
                className={inputStyles}
              />
            </label>
          </div>
          <div className="flex shrink-0 border-t border-char/10 bg-paper p-4">
            <button
              type="submit"
              className="flex flex-1 items-center justify-between gap-2 whitespace-nowrap rounded-full bg-ketchup px-5 py-3 font-bold text-paper transition hover:bg-char active:scale-95"
            >
              <span>Manda pra brasa</span>
              <span className="tabular-nums">{formatPrice(total)}</span>
            </button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}

interface SummaryProps {
  total: number;
  message: string | null;
  disabled: boolean;
  onOrder: () => void;
}

function Summary({ total, message, disabled, onOrder }: SummaryProps) {
  return (
    <>
      <p className="flex min-w-0 flex-col leading-tight">
        <span aria-live="polite" className={cn("truncate text-sm", message ? "font-semibold text-ember" : "text-paper/70")}>
          {message ?? "Seu lanche"}
        </span>
        <span key={total} className="animate-pop font-display text-2xl text-mustard">
          {formatPrice(total)}
        </span>
      </p>
      <Button
        variant="mustard"
        onClick={onOrder}
        disabled={disabled}
        className="shrink-0 px-5 py-2.5 text-sm disabled:pointer-events-none disabled:opacity-40"
      >
        Quero esse
      </Button>
    </>
  );
}
