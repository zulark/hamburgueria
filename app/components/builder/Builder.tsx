"use client";

import { useReducer } from "react";
import { defaultBurger } from "@/app/data/builder";
import { builderReducer, burgerName, burgerPrice, expandLayers, initBuilder, orderBlocker } from "@/app/lib/builder";
import { cart } from "@/app/lib/cart";
import { formatPrice } from "@/app/lib/format";
import { CUSTOM_ITEM_ID } from "@/app/lib/order";
import { BurgerStage } from "./BurgerStage";
import { IngredientPicker } from "./IngredientPicker";
import { LayerList } from "./LayerList";

export function Builder() {
  const [state, dispatch] = useReducer(builderReducer, defaultBurger, initBuilder);
  const layerIds = expandLayers(state.layers);
  const total = burgerPrice({ bread: state.bread, layers: layerIds });
  const blocker = orderBlocker(layerIds);

  const send = () => {
    if (blocker) return;
    const custom = { name: state.name.trim(), bread: state.bread, layers: layerIds };
    cart.add({ itemId: CUSTOM_ITEM_ID, quantity: 1, addonIds: [], custom }, burgerName(custom.name));
  };

  return (
    <div className="grid grid-cols-1 gap-x-12 lg:grid-cols-2">
      <div className="sticky top-16 z-10 -mx-4 h-72 bg-paper sm:-mx-6 sm:h-96 lg:mx-0 lg:h-160 lg:self-start">
        <BurgerStage bread={state.bread} layers={state.layers} />
      </div>

      <div className="flex flex-col gap-8 py-6 lg:py-16">
        <div>
          <h2 id="monte-o-seu-titulo" className="font-display text-6xl uppercase leading-none sm:text-7xl">
            Monte o seu
          </h2>
          <p className="mt-3 text-lg text-char/70">Escolhe o pão e empilha o resto. A ordem da lista é a ordem da mordida.</p>
        </div>

        <IngredientPicker
          bread={state.bread}
          layers={layerIds}
          onBread={(id) => dispatch({ type: "bread", id })}
          onAdd={(id) => dispatch({ type: "add", id })}
          onRemove={(id) => dispatch({ type: "decrement", id })}
        />

        <p aria-live="polite" className="-my-4 min-h-6 font-semibold text-ketchup">
          {state.warning}
        </p>

        <LayerList
          bread={state.bread}
          layers={state.layers}
          onQuantity={(uid, quantity) => dispatch({ type: "quantity", uid, quantity })}
          onReorder={(uid, index) => dispatch({ type: "reorder", uid, index })}
        />

        <div className="flex flex-col gap-4 rounded-3xl bg-char p-5 text-paper">
          <label className="flex flex-col gap-2">
            <span className="font-bold">Nome do lanche</span>
            <input
              value={state.name}
              onChange={(event) => dispatch({ type: "name", value: event.target.value })}
              maxLength={40}
              placeholder="O lanche do Felipe"
              className="rounded-2xl border-2 border-paper/20 bg-transparent px-4 py-3 placeholder:text-paper/40 focus:border-mustard focus:outline-none"
            />
          </label>
          <div className="flex items-center justify-between gap-4">
            <span key={total} className="animate-pop font-display text-4xl text-mustard">
              {formatPrice(total)}
            </span>
            <button
              type="button"
              onClick={send}
              disabled={Boolean(blocker)}
              className="rounded-full bg-ketchup px-6 py-3 font-bold text-paper transition hover:bg-paper hover:text-char active:scale-95 disabled:pointer-events-none disabled:opacity-40"
            >
              Manda pra chapa
            </button>
          </div>
          {blocker && <p className="text-sm text-paper/70">{blocker}</p>}
          <button
            type="button"
            onClick={() => dispatch({ type: "reset", burger: defaultBurger })}
            className="self-start text-sm font-semibold text-paper/60 underline-offset-4 hover:text-paper hover:underline"
          >
            Recomeçar
          </button>
        </div>
      </div>
    </div>
  );
}
