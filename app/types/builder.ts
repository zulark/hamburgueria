export type IngredientGroupId = "pao" | "carne" | "queijo" | "extras" | "molho";

export interface Ingredient {
  id: string;
  group: IngredientGroupId;
  name: string;
  price: number;
  color: string;
}

export interface IngredientGroup {
  id: IngredientGroupId;
  label: string;
  hint: string;
}

export interface CustomBurger {
  name: string;
  bread: string;
  layers: string[];
}
