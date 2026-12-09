import { Builder } from "@/app/components/builder/Builder";
import { Container } from "@/app/components/ui/Container";

export function BuilderSection() {
  return (
    <section id="monte-o-seu" aria-labelledby="monte-o-seu-titulo" className="scroll-mt-16 border-y border-paper/10 bg-char text-paper">
      <Container>
        <Builder />
      </Container>
    </section>
  );
}
