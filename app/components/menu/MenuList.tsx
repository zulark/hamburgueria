import { formatPrice } from "@/app/lib/format";
import type { MenuItem } from "@/app/types/menu";
import { TagPill } from "./TagPill";

function listOptions(options: string[]) {
  const lower = options.map((option, index) => (index === 0 ? option : option.toLowerCase()));
  return lower.length > 1 ? `${lower.slice(0, -1).join(", ")} ou ${lower.at(-1)}` : lower[0];
}

interface MenuListProps {
  id: string;
  title: string;
  items: MenuItem[];
}

export function MenuList({ id, title, items }: MenuListProps) {
  return (
    <div id={id} className="scroll-mt-32">
      <h2 className="font-display text-3xl uppercase">{title}</h2>
      <ul className="mt-5 flex flex-col gap-4">
        {items.map((item) => (
          <li key={item.id} className={item.soldOut ? "opacity-50" : undefined}>
            <div className="flex items-baseline gap-3">
              <span className="font-semibold">{item.name}</span>
              <span aria-hidden className="flex-1 border-b-2 border-dotted border-paper/25" />
              <span className="font-display text-xl text-mustard">{formatPrice(item.price)}</span>
            </div>
            {item.options && <p className="mt-1 text-sm text-paper/60">{listOptions(item.options)}</p>}
            {item.tags.length > 0 && (
              <div className="mt-2 flex gap-2">
                {item.tags.map((tag) => (
                  <TagPill key={tag} tag={tag} />
                ))}
              </div>
            )}
            {item.soldOut && <p className="mt-1 text-sm">Acabou por hoje. Volta amanhã cedo, digo, à noite.</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
