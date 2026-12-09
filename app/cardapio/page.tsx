import type { Metadata } from "next";
import { MenuSection } from "@/app/components/sections/MenuSection";

export const metadata: Metadata = {
  title: "Cardápio",
};

export default function CardapioPage() {
  return <MenuSection />;
}
