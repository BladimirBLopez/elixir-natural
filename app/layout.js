import "./globals.css";
import Navbar from "../components/Navbar";
import CartDrawer from "../components/CartDrawer";
import { CartProvider } from "../context/CartContext";
import Footer from "../components/Footer";
import { getAjustes } from "../lib/settings";
import ShowOnPublic from "../components/ShowOnPublic";
import WhatsAppButton from "../components/WhatsAppButton";
import { Inter, Playfair_Display } from "next/font/google";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });
const serif = Playfair_Display({ subsets: ["latin"], variable: "--font-serif" });

export async function generateMetadata() {
  const aj = await getAjustes();
  const p = aj.portada_url;
  const img = p ? (p.includes("/upload/") ? p.replace("/upload/", "/upload/c_fill,w_1200,h_630,q_auto,f_jpg/") : p) : null;
  return {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://elixirnatural.shop"),
  title: "Elixir Natural | Pan, kéfir y propóleo en Bolivia",
  description: "Pan, kéfir y propóleo naturales hechos con cuidado. Pide por la web o por WhatsApp.",
  openGraph: {
    type: "website",
    locale: "es_BO",
    siteName: "Elixir Natural",
    title: "Elixir Natural | Pan, kéfir y propóleo en Bolivia",
    description: "Pan, kéfir y propóleo naturales hechos con cuidado. Pide por la web o por WhatsApp.",
    ...(img ? { images: [{ url: img, width: 1200, height: 630 }] } : {}),
  },
  };
}

export default async function RootLayout({ children }) {
  const aj = await getAjustes();
  return (
    <html lang="es" className={`${sans.variable} ${serif.variable}`}>
      <body className="font-sans antialiased"><CartProvider>
        <ShowOnPublic><Navbar logo={aj.logo_url} /></ShowOnPublic>
        <main className="min-h-[70vh]">{children}</main>
        <ShowOnPublic><Footer a={aj} /></ShowOnPublic>
        <ShowOnPublic><WhatsAppButton /></ShowOnPublic>
        <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
