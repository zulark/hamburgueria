import { ButtonLink } from "@/app/components/ui/Button";
import { Container } from "@/app/components/ui/Container";

export function OrderBar() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-paper/10 bg-char py-3 text-paper md:hidden">
      <Container className="flex items-center justify-between gap-4">
        <p className="text-sm text-paper/80">Tá vazio aqui. A chapa tá quente, hein.</p>
        <ButtonLink href="/#cardapio" variant="mustard" className="shrink-0 px-5 py-2.5 text-sm">
          Ver cardápio
        </ButtonLink>
      </Container>
    </div>
  );
}
