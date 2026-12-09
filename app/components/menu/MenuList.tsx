import Image from "next/image";
import { cart } from "@/app/lib/cart";
import { cn } from "@/app/lib/cn";
import { formatPrice } from "@/app/lib/format";
import { asset } from "@/app/lib/paths";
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
      <h2 className="font-display text-3xl sm:text-5xl">{title}</h2>
      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
        {items.map((item) => (
          <li key={item.id} className={cn("relative", item.soldOut && "opacity-50")}>
            <button
              type="button"
              onClick={() => onSelect(item)}
              className="group flex w-full flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mustard"
            >
              {item.photo && (
                <span className="block overflow-hidden rounded-2xl bg-paper/5">
                  <Image
                    src={asset(item.photo)}
                    alt=""
                    width={640}
                    height={640}
                    sizes="(min-width: 1024px) 17rem, (min-width: 640px) 30vw, 46vw"
                    className="aspect-square w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </span>
              )}
              <span className="mt-4 font-bold leading-snug sm:text-lg">{item.name}</span>
              <span className="mt-1 font-display text-2xl text-mustard">{formatPrice(item.price)}</span>
              {item.options && <span className="mt-1 text-sm text-paper/60">{listOptions(item.options)}</span>}
              {item.tags.length > 0 && (
                <span className="mt-2 flex flex-wrap gap-2">
                  {item.tags.map((tag) => (
                    <TagPill key={tag} tag={tag} />
                  ))}
                </span>
              )}
              {item.soldOut && <span className="mt-1 text-sm">Acabou por hoje. Volta amanhã cedo, digo, à noite.</span>}
            </button>
            {item.photo && !item.options && !item.soldOut && (
              <button
                type="button"
                onClick={() => cart.add({ itemId: item.id, quantity: 1, addonIds: [] }, item.name)}
                aria-label={`Adicionar ${item.name} ao pedido`}
                className="absolute right-2 top-2 flex size-11 items-center justify-center rounded-full bg-mustard text-char shadow-lg transition hover:bg-paper active:scale-90"
              >
                <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={3}>
                  <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                </svg>
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
