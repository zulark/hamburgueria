import { BurgerCard } from "@/app/components/menu/BurgerCard";
import { MenuList } from "@/app/components/menu/MenuList";
import { Container } from "@/app/components/ui/Container";
import { categories, menu } from "@/app/data/menu";

const burgers = menu.filter((item) => item.category === "smash");
const extras = categories.filter((category) => category.id !== "smash");

export function MenuSection() {
  return (
    <section id="cardapio" aria-label="Cardápio" className="scroll-mt-16 bg-char text-paper">
      <nav aria-label="Categorias do cardápio" className="sticky top-16 z-30 border-b border-paper/10 bg-char">
        <Container>
          <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 py-3 sm:mx-0 sm:px-0">
            {categories.map((category) => (
              <li key={category.id} className="shrink-0">
                <a
                  href={`#${category.id}`}
                  className="block rounded-full border border-paper/20 px-4 py-2 text-sm font-semibold transition hover:border-mustard hover:text-mustard"
                >
                  {category.name}
                </a>
              </li>
            ))}
          </ul>
        </Container>
      </nav>

      <Container className="pb-24 pt-14">
        <div id="smash" className="scroll-mt-32">
          <h2 className="font-display text-4xl uppercase sm:text-5xl">{categories[0].name}</h2>
          <ul className="mt-10 grid gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
            {burgers.map((item) => (
              <BurgerCard key={item.id} item={item} />
            ))}
          </ul>
        </div>

        <div className="mt-24 grid gap-14 md:grid-cols-3 md:gap-10">
          {extras.map((category) => (
            <MenuList
              key={category.id}
              id={category.id}
              title={category.name}
              items={menu.filter((item) => item.category === category.id)}
            />
          ))}
        </div>
      </Container>
    </section>
  );
}
