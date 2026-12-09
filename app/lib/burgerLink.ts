import { addBlocker, findIngredient } from "@/app/lib/builder";
import type { CustomBurger } from "@/app/types/builder";

const RECIPE_PARAM = "lanche";
const NAME_PARAM = "nome";
const BUILDER_EVENT = "brasa:montar";

export type Recipe = Omit<CustomBurger, "name">;

export function encodeRecipe({ bread, layers }: Recipe) {
  return [bread, ...layers].join(".");
}

export function decodeRecipe(value: string | null): Recipe | null {
  if (!value) return null;
  const [bread, ...rest] = value.split(".");
  if (findIngredient(bread)?.group !== "pao") return null;
  const layers = rest.reduce<string[]>((list, id) => {
    const ingredient = findIngredient(id);
    if (!ingredient || ingredient.group === "pao" || addBlocker(list, id)) return list;
    return [...list, id];
  }, []);
  return { bread, layers };
}

export function burgerLink(burger: CustomBurger) {
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set(RECIPE_PARAM, encodeRecipe(burger));
  if (burger.name.trim()) url.searchParams.set(NAME_PARAM, burger.name.trim());
  url.hash = "monte-o-seu";
  return url.toString();
}

export function takeBurgerFromUrl(): CustomBurger | null {
  const url = new URL(window.location.href);
  const recipe = decodeRecipe(url.searchParams.get(RECIPE_PARAM));
  if (!recipe) return null;
  const name = (url.searchParams.get(NAME_PARAM) ?? "").slice(0, 40);
  url.searchParams.delete(RECIPE_PARAM);
  url.searchParams.delete(NAME_PARAM);
  window.history.replaceState(null, "", url);
  return { ...recipe, name };
}

export function openInBuilder(recipe: Recipe) {
  window.dispatchEvent(new CustomEvent<Recipe>(BUILDER_EVENT, { detail: recipe }));
  document.getElementById("monte-o-seu")?.scrollIntoView({ behavior: "smooth" });
}

export function onOpenInBuilder(handler: (recipe: Recipe) => void) {
  const listener = (event: Event) => handler((event as CustomEvent<Recipe>).detail);
  window.addEventListener(BUILDER_EVENT, listener);
  return () => window.removeEventListener(BUILDER_EVENT, listener);
}
