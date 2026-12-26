import "./globals.css";
import { after } from "next/server";
import { anularVencidos } from "../lib/services/vencidos";
import Navbar from "../components/Navbar";
import CartDrawer from "../components/CartDrawer";
import CartNotice from "../components/CartNotice";
import { CartProvider } from "../context/CartContext";
import Footer from "../components/Footer";
import { getAjustes } from "../lib/settings";
import { ogImagen } from "../lib/og";
import ShowOnPublic from "../components/ShowOnPublic";
import WhatsAppButton from "../components/WhatsAppButton";
import { Inter, Playfair_Display } from "next/font/google";
import { TIENDA_TITULO, TIENDA_DESC, TIENDA_CORTA } from "../lib/textos-tienda";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });
const serif = Playfair_Display({ subsets: ["latin"], variable: "--font-serif" });

export async function generateMetadata() {
  const img = await ogImagen();
  return {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://elixirnatural.shop"),
  title: `Elixir Natural | ${TIENDA_TITULO}`,
  description: TIENDA_DESC,
  openGraph: {
    type: "website",
    locale: "es_BO",
    siteName: "Elixir Natural",
    title: `Elixir Natural | ${TIENDA_TITULO}`,
    description: TIENDA_DESC,
    ...(img ? { images: [img] } : {}),
  },
  };
}

export default async function RootLayout({ children }) {
  const aj = await getAjustes();
  after(() => anularVencidos());
  return (
    <html lang="es" className={`${sans.variable} ${serif.variable}`}>
      <body className="font-sans antialiased"><CartProvider>
        <ShowOnPublic><Navbar logo={aj.logo_url} /></ShowOnPublic>
        <main className="min-h-[70vh]">{children}</main>
        <ShowOnPublic><Footer a={aj} /></ShowOnPublic>
        <ShowOnPublic><WhatsAppButton /></ShowOnPublic>
        <CartDrawer />
        <CartNotice />
        </CartProvider>
      </body>
    </html>
  );
}
