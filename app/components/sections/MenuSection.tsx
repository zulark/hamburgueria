import { MenuExplorer } from "@/app/components/menu/MenuExplorer";

export function MenuSection() {
  return (
    <section id="cardapio" aria-label="Cardápio" className="scroll-mt-16 bg-char text-paper">
      <MenuExplorer />
    </section>
  );
}
