"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Menu, X, ShoppingBag, Leaf, Snowflake, Search } from "lucide-react";
import WhatsAppIcon from "./WhatsAppIcon";
import { useCart } from "../context/CartContext";

const links = [
  { href: "/", label: "Inicio" },
  { href: "/tienda", label: "Tienda" },
  { href: "/nosotros", label: "Nosotros" },
  { href: "/contacto", label: "Contacto" },
];

export default function Navbar({ logo = "" }) {
  const [open, setOpen] = useState(false);
  const { count, setOpen: setCartOpen } = useCart();
  const pathname = usePathname() || "/";
  const activo = (href) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const router = useRouter();
  const [lupa, setLupa] = useState(false);
  const [q, setQ] = useState("");
  const buscar = (e) => {
    e.preventDefault();
    const t = q.trim().slice(0, 60);
    setLupa(false);
    setOpen(false);
    router.push(t ? `/tienda?q=${encodeURIComponent(t)}` : "/tienda");
  };
  const campo = (cls, extra = {}) => (
    <form onSubmit={buscar} role="search" className={cls}>
      <div className="relative mx-auto max-w-6xl">
        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-coffee/50" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar productos"
          aria-label="Buscar productos"
          className="w-full rounded-full border border-beige-dark bg-white py-2.5 pl-11 pr-4 text-base text-coffee outline-none transition focus:border-honey xl:text-sm"
          {...extra}
        />
      </div>
    </form>
  );
  return (
    <>
      <div className="bg-forest-dark text-beige">
        <div className="mx-auto flex max-w-6xl items-center justify-center gap-6 px-4 py-2 text-xs">
          <span className="flex items-center gap-1.5"><Leaf size={14} className="text-honey" /> Entregas a domicilio en Samaipata</span>
          <span className="hidden items-center gap-1.5 sm:flex"><Snowflake size={14} className="text-honey" /> Panadería: pedidos en la semana, entrega los sábados</span>
          <span className="hidden items-center gap-1.5 md:flex"><WhatsAppIcon size={14} className="text-honey" /> Pedidos por WhatsApp: 71312890</span>
        </div>
      </div>
      <header className="sticky top-0 z-40 border-b border-beige-dark bg-cream/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 font-serif text-2xl font-bold text-forest">
            {logo ? <img src={logo} alt="Elixir Natural" className="h-10 w-auto" /> : <Leaf size={26} className="text-honey-dark" />}
            <span className={logo ? "sr-only" : ""}>Elixir <span className="text-honey-dark">Natural</span></span>
          </Link>
          <nav className="hidden gap-8 md:flex">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={"border-b-2 py-1 text-sm font-medium transition hover:text-honey-dark " + (activo(l.href) ? "border-honey text-forest" : "border-transparent text-coffee")}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          {campo("mx-6 hidden max-w-xs flex-1 xl:block")}
          <div className="flex items-center gap-4">
            <button onClick={() => { setLupa(!lupa); setOpen(false); }} className="rounded-full p-2.5 text-forest transition hover:bg-beige xl:hidden" aria-label="Buscar">
              {lupa ? <X size={24} /> : <Search size={24} />}
            </button>
            <button onClick={() => setCartOpen(true)} className="relative rounded-full p-2.5 text-forest transition hover:bg-beige" aria-label="Carrito">
              <ShoppingBag size={24} />
              {count > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-honey px-1 text-xs font-bold text-forest-dark">{count}</span>
              ) : null}
            </button>
            <button onClick={() => { setOpen(!open); setLupa(false); }} className="rounded-full p-2.5 text-forest transition hover:bg-beige md:hidden" aria-label="Menú">
              {open ? <X size={26} /> : <Menu size={26} />}
            </button>
          </div>
        </div>
        {open ? (
          <nav className="absolute inset-x-0 top-full max-h-[calc(100vh-4rem)] overflow-y-auto border-b border-beige-dark bg-cream px-4 py-2 shadow-xl md:hidden">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className={"block border-b border-beige py-3 text-base font-medium last:border-0 " + (activo(l.href) ? "text-forest" : "text-coffee")}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        ) : null}
      {lupa ? campo("border-t border-beige-dark bg-cream px-4 py-3 xl:hidden", { autoFocus: true }) : null}
      </header>
    </>
  );
}
