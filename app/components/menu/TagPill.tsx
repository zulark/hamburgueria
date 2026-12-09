import type { Tag } from "@/app/types/menu";

const tags: Record<Tag, { label: string; className: string }> = {
  veggie: { label: "veggie", className: "bg-pickle text-paper" },
  picante: { label: "picante", className: "bg-ketchup text-paper" },
  "mais-pedido": { label: "mais pedido", className: "bg-mustard text-char" },
  novo: { label: "novo", className: "bg-paper text-char" },
};

export function TagPill({ tag }: { tag: Tag }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${tags[tag].className}`}>{tags[tag].label}</span>
  );
}
