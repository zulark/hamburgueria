import type { Metadata, Viewport } from "next";
import { Archivo, Shrikhand } from "next/font/google";
import { CartDrawer } from "./components/cart/CartDrawer";
import { CartToast } from "./components/cart/CartToast";
import { OrderBar } from "./components/cart/OrderBar";
import { Footer } from "./components/layout/Footer";
import { Header } from "./components/layout/Header";
import "./globals.css";

const shrikhand = Shrikhand({
  variable: "--font-shrikhand",
  weight: "400",
  subsets: ["latin"],
});

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://zulark.github.io"),
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "BRASA 41",
    title: "BRASA 41 · Burger na brasa",
    description: "Burger na brasa em Curitiba. Monte o seu e peça pelo WhatsApp.",
    url: "/hamburgueria/",
  },
  twitter: {
    card: "summary_large_image",
  },
  title: {
    default: "BRASA 41 · Burger na brasa",
    template: "%s · BRASA 41",
  },
  description:
    "Burger na brasa sem caô.",
};

export const viewport: Viewport = {
  themeColor: "#1c1a17",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${shrikhand.variable} ${archivo.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <OrderBar />
        <CartDrawer />
        <CartToast />
      </body>
    </html>
  );
}
