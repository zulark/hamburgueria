import { cn } from "@/app/lib/cn";

export function chipStyles(selected: boolean, className?: string) {
  return cn(
    "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition active:scale-95",
    selected ? "border-mustard bg-mustard text-char" : "border-paper/20 text-paper hover:border-mustard hover:text-mustard",
    className,
  );
}
