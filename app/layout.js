import "./globals.css";
import Navbar from "../components/Navbar";
import CartDrawer from "../components/CartDrawer";
import { CartProvider } from "../context/CartContext";
import Footer from "../components/Footer";
import WhatsAppButton from "../components/WhatsAppButton";
import { Inter, Playfair_Display } from "next/font/google";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });
const serif = Playfair_Display({ subsets: ["latin"], variable: "--font-serif" });

export const metadata = {
  title: "Elixir Natural",
  description: "Kéfir, miel, propóleo, café y crema de miel. Productos naturales de Bolivia.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${sans.variable} ${serif.variable}`}>
      <body className="font-sans antialiased"><CartProvider>
        <Navbar />
        <main className="min-h-[70vh]">{children}</main>
        <Footer />
        <WhatsAppButton />
        <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
