export type CategoryId = "burgers" | "acompanhamentos" | "bebidas" | "sobremesas";

export type Tag = "veggie" | "picante" | "mais-pedido" | "novo";

export interface Category {
  id: CategoryId;
  name: string;
}

export interface MenuItem {
  id: string;
  category: CategoryId;
  name: string;
  description?: string;
  price: number;
  tags: Tag[];
  options?: string[];
  soldOut?: boolean;
  dishOfTheDay?: boolean;
  image?: MenuImage;
  photo?: string;
  recipe?: Recipe;
}

export interface Recipe {
  bread: string;
  layers: string[];
}

export interface MenuImage {
  src: string;
  width: number;
  height: number;
}

export interface Addon {
  id: string;
  name: string;
  price: number;
}
