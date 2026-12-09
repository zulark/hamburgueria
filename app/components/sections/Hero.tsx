import Image from "next/image";
import { BackgroundVideo } from "@/app/components/ui/BackgroundVideo";
import { ButtonLink } from "@/app/components/ui/Button";
import { Container } from "@/app/components/ui/Container";
import { Embers } from "@/app/components/ui/Embers";
import { FireText } from "@/app/components/ui/FireText";
import { asset } from "@/app/lib/paths";

export function Hero() {
  return (
    <section className="relative isolate overflow-clip bg-char text-paper">
      <div className="absolute inset-0 -z-10 scroll-drift-slow">
        <BackgroundVideo
          sources={[
            { src: "/videos/grelha-720.mp4", media: "(min-width: 768px)" },
            { src: "/videos/grelha-540.mp4" },
          ]}
          poster="/videos/grelha.webp"
          className="size-full object-cover"
        />
      </div>
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-char via-char/70 to-char/40" />
      <Embers className="-z-10" />

      <Container className="flex scroll-drift-out flex-col items-center pb-16 pt-10 text-center sm:pb-20 sm:pt-14">
        <h1 className="flex flex-col items-center font-display text-mega">
          <span>Assado</span>
          <Image
            src={asset("/images/hero.webp")}
            alt=""
            width={1400}
            height={1209}
            preload
            sizes="(min-width: 640px) 28rem, 75vw"
            className="relative z-10 -my-6 h-auto w-3/4 max-w-md mask-b-from-80% mask-b-to-98% drop-shadow-2xl sm:-my-10"
          />
          <span className="relative z-20">
            Na{" "}
            <FireText>
              <span className="text-fire">brasa.</span>
            </FireText>
          </span>
        </h1>
        <p className="mt-6 text-2xl font-bold sm:text-3xl">Montado do seu jeito.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/#monte-o-seu" variant="mustard">
            Montar meu lanche
          </ButtonLink>
          <ButtonLink href="/#cardapio" variant="outline" className="hover:border-paper hover:bg-paper hover:text-char">
            Ver cardápio
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
