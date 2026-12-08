import Image from "next/image";
import { Button } from "@/app/components/ui/Button";
import { formatPrice } from "@/app/lib/format";
import { asset } from "@/app/lib/paths";
import type { MenuItem } from "@/app/types/menu";

interface DishOfTheDayProps {
  item: MenuItem;
  onSelect: (item: MenuItem) => void;
}

export function DishOfTheDay({ item, onSelect }: DishOfTheDayProps) {
  return (
    <article className="grid items-center gap-6 rounded-3xl bg-mustard p-6 text-char sm:grid-cols-2 sm:gap-10 sm:p-10">
      {item.image && (
        <Image
          src={asset(item.image.src)}
          alt={item.name}
          width={item.image.width}
          height={item.image.height}
          sizes="(min-width: 640px) 28rem, 80vw"
          className="mx-auto h-auto w-full max-w-sm"
        />
      )}
      <div>
        <p className="font-bold">Prato do dia</p>
        <h2 className="mt-1 font-display text-5xl uppercase leading-none sm:text-6xl">{item.name}</h2>
        <p className="mt-4 max-w-sm text-lg">{item.description}</p>
        <div className="mt-6 flex flex-wrap items-center gap-5">
          <span className="font-display text-4xl">{formatPrice(item.price)}</span>
          <Button onClick={() => onSelect(item)}>Quero esse</Button>
        </div>
      </div>
    </article>
  );
}
