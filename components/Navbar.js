"use client";
import Link from "next/link";
import { useState } from "react";
import { Menu, X, ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartContext";

const links = [
  { href: "/", label: "Inicio" },
  { href: "/tienda", label: "Tienda" },
  { href: "/nosotros", label: "Nosotros" },
  { href: "/contacto", label: "Contacto" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { count, setOpen: setCartOpen } = useCart();
  return (
    <header className="sticky top-0 z-40 border-b border-beige-dark bg-cream/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="font-serif text-2xl font-bold text-forest">
          Elixir <span className="text-honey-dark">Natural</span>
        </Link>
        <nav className="hidden gap-8 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="text-sm font-medium text-coffee transition hover:text-honey-dark">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-4">
          <button onClick={() => setCartOpen(true)} className="relative text-forest" aria-label="Carrito">
            <ShoppingBag size={24} />
            {count > 0 ? (
              <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-honey px-1 text-xs font-bold text-forest-dark">{count}</span>
            ) : null}
          </button>
          <button onClick={() => setOpen(!open)} className="text-forest md:hidden" aria-label="Menú">
            {open ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>
      </div>
      {open ? (
        <nav className="border-t border-beige-dark bg-cream px-4 py-3 md:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block py-3 text-base font-medium text-coffee">
              {l.label}
            </Link>
          ))}
        </nav>
      ) : null}
    </header>
  );
}
