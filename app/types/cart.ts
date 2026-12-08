import type { CustomBurger } from "@/app/types/builder";

export type OrderType = "delivery" | "retirada" | "mesa";

export interface CartLine {
  itemId: string;
  quantity: number;
  addonIds: string[];
  option?: string;
  note?: string;
  custom?: CustomBurger;
}

export interface CartEntry extends CartLine {
  key: string;
}
