"use client";
import { usePathname } from "next/navigation";
import WhatsAppIcon from "./WhatsAppIcon";

const WA = process.env.NEXT_PUBLIC_WHATSAPP || "59171312890";

export default function WhatsAppButton() {
  // Al comprar tapa los campos y botones. El contacto sigue en el pie y en el pedido
  if (/^\/(checkout|pedido|producto)/.test(usePathname() || "")) return null;
  const href = `https://wa.me/${WA}?text=${encodeURIComponent("Hola Elixir Natural, quisiera más información.")}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribir por WhatsApp"
      className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105"
    >
      <WhatsAppIcon size={32} />
    </a>
  );
}
