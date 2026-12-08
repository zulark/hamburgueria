import { Container } from "@/app/components/ui/Container";
import { contact } from "@/app/data/site";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="bg-char pb-28 pt-12 text-paper md:pb-12">
      <Container className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-3">
          <Logo />
          <p className="max-w-sm text-sm text-paper/60">
            Marca fictícia, criada para portfólio. Fotos de Jonathan Borba e vídeos de Italo Bicca e Florian Delée, no Pexels.
          </p>
        </div>
        <a
          href={contact.github}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-semibold underline underline-offset-4 transition hover:text-mustard"
        >
          Código no GitHub
        </a>
      </Container>
    </footer>
  );
}
