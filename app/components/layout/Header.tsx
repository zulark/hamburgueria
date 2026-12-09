import Link from "next/link";
import { CartButton } from "@/app/components/cart/CartButton";
import { Container } from "@/app/components/ui/Container";
import { navLinks } from "@/app/data/site";
import { Logo } from "./Logo";
import { OpenBadge } from "./OpenBadge";

export function Header() {
  return (
    <header className="sticky top-0 z-40 bg-char text-paper">
      <Container className="flex h-16 items-center justify-between gap-6">
        <div className="flex min-w-0 items-center gap-3">
          <Logo />
          <OpenBadge />
        </div>
        <nav aria-label="Principal" className="hidden md:block">
          <ul className="flex gap-8 text-sm font-semibold">
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition hover:text-mustard">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <CartButton />
      </Container>
    </header>
  );
}
