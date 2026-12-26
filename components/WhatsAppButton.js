"use client";
import { usePathname } from "next/navigation";
import WhatsAppIcon from "./WhatsAppIcon";
import { useCart } from "../context/CartContext";

const WA = process.env.NEXT_PUBLIC_WHATSAPP || "59171312890";

export default function WhatsAppButton() {
  // Al comprar tapa los campos y botones. El contacto sigue en el pie y en el pedido
  const pathname = usePathname() || "";
  const { notice } = useCart();
  if (/^\/(checkout|pedido|producto)/.test(pathname)) return null;
  if (notice) return null;
  const href = `https://wa.me/${WA}?text=${encodeURIComponent("Hola Elixir Natural, quisiera más información.")}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribir por WhatsApp"
      className="fixed bottom-5 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105"
    >
      <WhatsAppIcon size={32} />
    </a>
  );
}
