import { Container } from "@/app/components/ui/Container";
import { contact, faq, openingHours } from "@/app/data/site";
import { formatHoursRange } from "@/app/lib/hours";

const linkClass = "font-semibold underline underline-offset-4 transition hover:text-ketchup";

export function Info() {
  return (
    <section id="onde-estamos" aria-labelledby="onde-estamos-titulo" className="scroll-mt-16 py-20 sm:py-24">
      <Container className="grid gap-14 lg:grid-cols-3 lg:gap-12">
        <div className="flex flex-col gap-5">
          <h2 id="onde-estamos-titulo" className="font-display text-4xl uppercase leading-none">
            {contact.neighborhood}
          </h2>
          <p className="text-lg">
            A duas quadras do Largo da Ordem. Delivery pelo WhatsApp, retirada no balcão ou mesa pra comer aqui.
          </p>
          <ul className="flex flex-col gap-2 text-lg">
            <li>
              <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer" className={linkClass}>
                WhatsApp {contact.whatsappLabel}
              </a>
            </li>
            <li>
              <a href={`https://instagram.com/${contact.instagram}`} target="_blank" rel="noopener noreferrer" className={linkClass}>
                @{contact.instagram}
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-2xl uppercase">Horários</h3>
          <dl className="mt-3 flex flex-col">
            {openingHours.map((day) => (
              <div key={day.weekday} className="flex justify-between gap-4 border-b border-char/15 py-2.5">
                <dt>{day.label}</dt>
                <dd className={day.open ? "font-semibold" : "text-char/50"}>{formatHoursRange(day.open, day.close)}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <h3 className="font-display text-2xl uppercase">Perguntas rápidas</h3>
          <div className="mt-3 flex flex-col">
            {faq.map((item) => (
              <details key={item.question} className="group border-b border-char/15 py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {item.question}
                  <span aria-hidden className="text-xl text-ketchup transition group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="pt-2 text-char/70">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
