import type { MenuItem, Tag } from "@/app/types/menu";

export function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

export function matchesItem(item: MenuItem, query: string, tag: Tag | null) {
  if (tag && !item.tags.includes(tag)) return false;
  if (!query) return true;
  const haystack = normalize([item.name, item.description, ...(item.options ?? [])].join(" "));
  return normalize(query)
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}
