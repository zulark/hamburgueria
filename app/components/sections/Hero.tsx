import Image from "next/image";
import { ButtonLink } from "@/app/components/ui/Button";
import { Container } from "@/app/components/ui/Container";
import { asset } from "@/app/lib/paths";

export function Hero() {
  return (
    <section className="overflow-hidden bg-mustard text-char">
      <Container className="flex flex-col items-center pb-16 pt-10 text-center sm:pb-20 sm:pt-14">
        <h1 className="flex flex-col items-center font-display text-mega uppercase">
          <span>Amassado</span>
          <Image
            src={asset("/images/hero.webp")}
            alt=""
            width={1400}
            height={1209}
            preload
            sizes="(min-width: 640px) 28rem, 75vw"
            className="relative z-10 -my-6 h-auto w-3/4 max-w-md sm:-my-10"
          />
          <span className="relative z-20">na chapa.</span>
        </h1>
        <p className="mt-6 text-2xl font-bold sm:text-3xl">Montado do seu jeito.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/#monte-o-seu">Montar meu lanche</ButtonLink>
          <ButtonLink href="/#cardapio" variant="outline">
            Ver cardápio
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
