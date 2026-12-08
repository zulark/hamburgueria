import { Container } from "@/app/components/ui/Container";
import { reviews } from "@/app/data/site";

export function Reviews() {
  return (
    <section aria-labelledby="avaliacoes-titulo" className="overflow-hidden bg-char py-16 text-paper">
      <Container>
        <h2 id="avaliacoes-titulo" className="font-display text-4xl uppercase leading-none">
          Quem comeu, falou
        </h2>
        <ul className="-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6">
          {reviews.map((review) => (
            <li key={review.handle} className="w-72 shrink-0 snap-start rounded-2xl bg-paper p-5 text-char">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="flex size-9 items-center justify-center rounded-full bg-mustard font-display text-lg uppercase"
                >
                  {review.handle[0]}
                </span>
                <p className="text-sm font-bold">{review.handle}</p>
                <p className="ml-auto text-sm text-char/50">{review.when}</p>
              </div>
              <p className="mt-4">{review.text}</p>
              <p className="mt-4 flex items-center gap-1.5 text-sm text-char/60">
                <svg aria-hidden viewBox="0 0 24 24" className="size-4 fill-ketchup">
                  <path d="M12 21s-7.5-4.6-9.6-9.2C1 8.6 3 5 6.6 5c2 0 3.4 1.1 4.4 2.5C12 6.1 13.4 5 15.4 5 19 5 21 8.6 19.6 11.8 17.5 16.4 12 21 12 21Z" />
                </svg>
                {review.likes} curtidas
              </p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
