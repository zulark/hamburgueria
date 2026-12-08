import { cn } from "@/app/lib/cn";

interface MarqueeProps {
  items: string[];
  className?: string;
}

function Track({ items, hidden }: { items: string[]; hidden?: boolean }) {
  return (
    <ul aria-hidden={hidden} className="flex shrink-0 items-center">
      {items.map((item) => (
        <li key={item} className="flex items-center gap-8 pr-8">
          {item}
          <span aria-hidden className="size-2 rounded-full bg-current opacity-50" />
        </li>
      ))}
    </ul>
  );
}

export function Marquee({ items, className }: MarqueeProps) {
  return (
    <div className={cn("overflow-hidden whitespace-nowrap py-4 font-display text-3xl uppercase", className)}>
      <div className="flex w-max animate-marquee motion-reduce:animate-none">
        <Track items={items} />
        <Track items={items} hidden />
      </div>
    </div>
  );
}
