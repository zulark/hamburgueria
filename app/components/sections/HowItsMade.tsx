import { Container } from "@/app/components/ui/Container";

const steps = [
  { title: "A bola", text: "90 g de carne moída na hora. Sal, pimenta e mais nada." },
  { title: "A prensa", text: "Chapa a 230 °C e espátula pesada. Dez segundos sem dó." },
  { title: "A casquinha", text: "A chapa faz o resto. A gente só vira e cobre de cheddar." },
];

export function HowItsMade() {
  return (
    <section aria-labelledby="como-e-feito-titulo" className="bg-mustard py-12">
      <Container className="grid gap-8 lg:grid-cols-4 lg:items-start">
        <h2 id="como-e-feito-titulo" className="font-display text-4xl uppercase leading-none">
          Como é feito
        </h2>
        <ol className="grid gap-6 sm:grid-cols-3 lg:col-span-3">
          {steps.map((step, index) => (
            <li key={step.title} className="flex gap-4">
              <span aria-hidden className="font-display text-5xl leading-none text-ketchup">
                {index + 1}
              </span>
              <div>
                <h3 className="font-bold">{step.title}</h3>
                <p className="mt-1 text-char/80">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
