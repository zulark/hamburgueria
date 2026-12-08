import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" aria-label="CHAPA 47, início" className="flex items-center gap-1.5 font-display text-2xl uppercase leading-none">
      Chapa
      <span className="rounded-sm bg-mustard px-1.5 py-0.5 text-char">47</span>
    </Link>
  );
}
