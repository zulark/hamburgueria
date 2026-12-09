import { BrasaSection } from "./components/sections/BrasaSection";
import { BuilderSection } from "./components/sections/BuilderSection";
import { Hero } from "./components/sections/Hero";
import { Info } from "./components/sections/Info";
import { MenuSection } from "./components/sections/MenuSection";
import { Reviews } from "./components/sections/Reviews";
// import { Marquee } from "./components/ui/Marquee";
// import { marqueePhrases } from "./data/site";

export default function Home() {
  return (
    <>
      <Hero />
      {/* <Marquee items={marqueePhrases} className="bg-ketchup text-paper" /> */}
      <MenuSection />
      <BrasaSection />
      <BuilderSection />
      <Reviews />
      <Info />
    </>
  );
}
