import { BackgroundVideo } from "@/app/components/ui/BackgroundVideo";
import { Container } from "@/app/components/ui/Container";
import { Embers } from "@/app/components/ui/Embers";

export function BrasaSection() {
  return (
    <section aria-labelledby="brasa-titulo" className="relative isolate overflow-clip bg-char py-32 text-paper sm:py-48">
      <div className="absolute inset-0 -z-10 view-parallax">
        <BackgroundVideo sources={[{ src: "/videos/brasa-540.mp4" }]} poster="/videos/brasa.webp" className="size-full object-cover" />
      </div>
      <div aria-hidden className="absolute inset-0 -z-10 bg-char/35" />
      <Embers className="-z-10" />
      <Container>
        <h2 id="brasa-titulo" className="max-w-3xl font-display text-6xl uppercase leading-none sm:text-8xl">
          Hamburguer com gosto de churrasco.
        </h2>
        <p className="mt-6 max-w-md text-lg text-paper/80">
          Nosso blend especial traz a maciez e suculência perfeita para os nossos burguers, além de uma explosão de sabor.
        </p>
      </Container>
    </section>
  );
}
