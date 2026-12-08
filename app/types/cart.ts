export interface CartLine {
  itemId: string;
  quantity: number;
  addonIds: string[];
  option?: string;
  note?: string;
}
