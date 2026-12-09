import type { Ingredient, IngredientGroup } from "@/app/types/builder";

export const MAX_LAYERS = 10;
export const MAX_PATTIES = 4;
export const EXTRA_SAUCE_PRICE = 200;

export const ingredientGroups: IngredientGroup[] = [
  { id: "pao", label: "Pão", hint: "Já vem com um molho." },
  { id: "carne", label: "Carne", hint: "De 1 a 4." },
  { id: "queijo", label: "Queijo", hint: "Derrete por cima da carne." },
  { id: "extras", label: "Extras", hint: "Pode repetir." },
  { id: "molho", label: "Molho", hint: "O primeiro é por conta da casa." },
];

export const ingredients: Ingredient[] = [
  { id: "brioche", group: "pao", name: "Brioche", price: 1000, color: "#e0953f" },
  { id: "australiano", group: "pao", name: "Australiano", price: 1200, color: "#6b3a22" },
  { id: "sem-gluten", group: "pao", name: "Sem glúten", price: 1400, color: "#e8bd7a" },

  { id: "blend", group: "carne", name: "Blend 160 g", price: 1300, color: "#5c3524" },
  { id: "grao-de-bico", group: "carne", name: "Burger de grão-de-bico", price: 1300, color: "#b98b4e" },

  { id: "cheddar", group: "queijo", name: "Cheddar", price: 400, color: "#f29e0c" },
  { id: "prato", group: "queijo", name: "Queijo prato", price: 400, color: "#f6d55c" },
  { id: "pepper-jack", group: "queijo", name: "Pepper jack", price: 500, color: "#f3e2b3" },

  { id: "bacon", group: "extras", name: "Bacon", price: 600, color: "#b4402a" },
  { id: "cebola-caramelizada", group: "extras", name: "Cebola caramelizada", price: 400, color: "#a5622a" },
  { id: "cebola-crispy", group: "extras", name: "Cebola crispy", price: 400, color: "#d9a441" },
  { id: "picles", group: "extras", name: "Picles", price: 200, color: "#7d9a3c" },
  { id: "alface", group: "extras", name: "Alface", price: 200, color: "#86b947" },
  { id: "tomate", group: "extras", name: "Tomate", price: 300, color: "#d9381e" },
  { id: "jalapeno", group: "extras", name: "Jalapeño", price: 300, color: "#3f8a2b" },
  { id: "ovo", group: "extras", name: "Ovo", price: 400, color: "#fbf6ea" },

  { id: "molho-casa", group: "molho", name: "Molho da casa", price: 0, color: "#f0c987" },
  { id: "molho-alho", group: "molho", name: "Maionese de alho", price: 0, color: "#f4efdc" },
  { id: "molho-chipotle", group: "molho", name: "Chipotle", price: 0, color: "#d9673a" },
  { id: "molho-barbecue", group: "molho", name: "Barbecue", price: 0, color: "#6b2a14" },
];

export const defaultBurger = {
  name: "",
  bread: "brioche",
  layers: ["molho-casa", "blend", "cheddar"],
};
