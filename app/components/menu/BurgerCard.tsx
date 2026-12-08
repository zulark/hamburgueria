import Image from "next/image";
import { cn } from "@/app/lib/cn";
import { formatPrice } from "@/app/lib/format";
import { asset } from "@/app/lib/paths";
import type { MenuItem } from "@/app/types/menu";
import { TagPill } from "./TagPill";

interface BurgerCardProps {
  item: MenuItem;
  onSelect: (item: MenuItem) => void;
}

export function BurgerCard({ item, onSelect }: BurgerCardProps) {
  return (
    <li className={cn("group relative flex flex-col", item.soldOut && "opacity-50")}>
      <div className="flex h-52 items-end justify-center sm:h-60">
        {item.image && (
          <Image
            src={asset(item.image.src)}
            alt=""
            width={item.image.width}
            height={item.image.height}
            sizes="(min-width: 1024px) 22rem, (min-width: 640px) 45vw, 90vw"
            className="h-auto max-h-full w-auto max-w-full transition duration-300 group-hover:-translate-y-1"
          />
        )}
      </div>
      <div className="mt-6 flex items-baseline justify-between gap-4 border-t border-paper/15 pt-4">
        <h3 className="font-display text-3xl uppercase">{item.name}</h3>
        <p className="font-display text-3xl text-mustard">{formatPrice(item.price)}</p>
      </div>
      {item.description && <p className="mt-2 max-w-sm text-paper/70">{item.description}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {item.tags.map((tag) => (
          <TagPill key={tag} tag={tag} />
        ))}
        <button
          type="button"
          onClick={() => onSelect(item)}
          aria-label={`Ver ${item.name}`}
          className="ml-auto rounded-full bg-paper px-4 py-2 text-sm font-bold text-char transition after:absolute after:inset-0 hover:bg-mustard group-hover:bg-mustard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mustard cursor-pointer"
        >
          Adicionar
        </button>
      </div>
    </li>
  );
}
