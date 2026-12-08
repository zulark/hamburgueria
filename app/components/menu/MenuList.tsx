import { formatPrice } from "@/app/lib/format";
import type { MenuItem } from "@/app/types/menu";
import { TagPill } from "./TagPill";

export function listOptions(options: string[]) {
  const lower = options.map((option, index) => (index === 0 ? option : option.toLowerCase()));
  return lower.length > 1 ? `${lower.slice(0, -1).join(", ")} ou ${lower.at(-1)}` : lower[0];
}

interface MenuListProps {
  id: string;
  title: string;
  items: MenuItem[];
  onSelect: (item: MenuItem) => void;
}

export function MenuList({ id, title, items, onSelect }: MenuListProps) {
  return (
    <div id={id} className="scroll-mt-32">
      <h2 className="font-display text-3xl uppercase">{title}</h2>
      <ul className="mt-5 flex flex-col gap-2">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onSelect(item)}
              className="-mx-3 block w-full rounded-xl px-3 py-2 text-left transition hover:bg-paper/5 focus-visible:outline-2 focus-visible:outline-mustard"
            >
              <span className={item.soldOut ? "block opacity-50" : "block"}>
                <span className="flex items-baseline gap-3">
                  <span className="font-semibold">{item.name}</span>
                  <span aria-hidden className="flex-1 border-b-2 border-dotted border-paper/25" />
                  <span className="font-display text-xl text-mustard">{formatPrice(item.price)}</span>
                </span>
                {item.options && <span className="mt-1 block text-sm text-paper/60">{listOptions(item.options)}</span>}
                {item.tags.length > 0 && (
                  <span className="mt-2 flex gap-2">
                    {item.tags.map((tag) => (
                      <TagPill key={tag} tag={tag} />
                    ))}
                  </span>
                )}
                {item.soldOut && <span className="mt-1 block text-sm">Acabou por hoje. Volta amanhã cedo, digo, à noite.</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
