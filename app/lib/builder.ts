import { EXTRA_SAUCE_PRICE, MAX_LAYERS, MAX_PATTIES, ingredients } from "@/app/data/builder";
import type { CustomBurger, Ingredient } from "@/app/types/builder";

export interface Layer {
  uid: number;
  id: string;
  quantity: number;
}

export interface BuilderState {
  name: string;
  bread: string;
  layers: Layer[];
  nextUid: number;
  warning: string | null;
}

export type BuilderAction =
  | { type: "add"; id: string }
  | { type: "decrement"; id: string }
  | { type: "quantity"; uid: number; quantity: number }
  | { type: "reorder"; uid: number; index: number }
  | { type: "bread"; id: string }
  | { type: "name"; value: string }
  | { type: "reset"; burger: Omit<CustomBurger, "name"> };

export function findIngredient(id: string): Ingredient | undefined {
  return ingredients.find((ingredient) => ingredient.id === id);
}

function groupOf(id: string) {
  return findIngredient(id)?.group;
}

export function expandLayers(layers: Layer[]) {
  return layers.flatMap((layer) => Array.from({ length: layer.quantity }, () => layer.id));
}

export function countGroup(layers: string[], group: Ingredient["group"]) {
  return layers.filter((id) => groupOf(id) === group).length;
}

export function burgerPrice({ bread, layers }: Omit<CustomBurger, "name">) {
  const base = (findIngredient(bread)?.price ?? 0) + layers.reduce((sum, id) => sum + (findIngredient(id)?.price ?? 0), 0);
  return base + Math.max(0, countGroup(layers, "molho") - 1) * EXTRA_SAUCE_PRICE;
}

export function addBlocker(layers: string[], id: string) {
  if (layers.length >= MAX_LAYERS) return "Limite de adicionais.";
  if (groupOf(id) === "carne" && countGroup(layers, "carne") >= MAX_PATTIES) return "Quatro carnes é o limite da grelha.";
  return null;
}

export function orderBlocker(layers: string[]) {
  return countGroup(layers, "carne") === 0 ? "Bota pelo menos uma carne." : null;
}

export function describeLayers(layers: string[]) {
  const rows = layers.reduce<{ id: string; count: number }[]>((list, id) => {
    const last = list.at(-1);
    return last?.id === id ? [...list.slice(0, -1), { id, count: last.count + 1 }] : [...list, { id, count: 1 }];
  }, []);
  return rows.map(({ id, count }) => `${count > 1 ? `${count}x ` : ""}${findIngredient(id)?.name.toLowerCase() ?? ""}`).join(", ");
}

export function burgerName(name: string) {
  return name.trim() || "Lanche montado";
}

export function initBuilder(burger: Omit<CustomBurger, "name">, firstUid = 0): BuilderState {
  const layers = burger.layers.reduce<Layer[]>((list, id) => {
    const last = list.at(-1);
    if (last?.id === id) return [...list.slice(0, -1), { ...last, quantity: last.quantity + 1 }];
    return [...list, { uid: firstUid + list.length, id, quantity: 1 }];
  }, []);
  return { name: "", bread: burger.bread, layers, nextUid: firstUid + layers.length, warning: null };
}

function changeQuantity(state: BuilderState, uid: number, quantity: number): BuilderState {
  const layer = state.layers.find((entry) => entry.uid === uid);
  if (!layer) return state;
  if (quantity > layer.quantity) {
    const blocker = addBlocker(expandLayers(state.layers), layer.id);
    if (blocker) return { ...state, warning: blocker };
  }
  return {
    ...state,
    layers:
      quantity <= 0
        ? state.layers.filter((entry) => entry.uid !== uid)
        : state.layers.map((entry) => (entry.uid === uid ? { ...entry, quantity } : entry)),
    warning: null,
  };
}

export function builderReducer(state: BuilderState, action: BuilderAction): BuilderState {
  switch (action.type) {
    case "add": {
      const existing = state.layers.findLast((layer) => layer.id === action.id);
      if (existing) return changeQuantity(state, existing.uid, existing.quantity + 1);
      const blocker = addBlocker(expandLayers(state.layers), action.id);
      if (blocker) return { ...state, warning: blocker };
      return {
        ...state,
        layers: [...state.layers, { uid: state.nextUid, id: action.id, quantity: 1 }],
        nextUid: state.nextUid + 1,
        warning: null,
      };
    }
    case "decrement": {
      const existing = state.layers.findLast((layer) => layer.id === action.id);
      return existing ? changeQuantity(state, existing.uid, existing.quantity - 1) : state;
    }
    case "quantity":
      return changeQuantity(state, action.uid, action.quantity);
    case "reorder": {
      const layer = state.layers.find((entry) => entry.uid === action.uid);
      if (!layer) return state;
      const rest = state.layers.filter((entry) => entry.uid !== action.uid);
      const index = Math.max(0, Math.min(rest.length, action.index));
      return { ...state, layers: [...rest.slice(0, index), layer, ...rest.slice(index)] };
    }
    case "bread":
      return { ...state, bread: action.id };
    case "name":
      return { ...state, name: action.value };
    case "reset":
      return { ...initBuilder(action.burger, state.nextUid), name: state.name };
  }
}
