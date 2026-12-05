"use client";
import { useState } from "react";
import Link from "next/link";
import { Toaster } from "sonner";
import { usePathname } from "next/navigation";
import { salirAccion } from "../../app/admin/cambiar-clave/actions";
import {
  LayoutDashboard, Package, Boxes, ClipboardList,
  Users, ShoppingCart, Wallet, Truck, Menu, X, UserCog, KeyRound, LogOut,
} from "lucide-react";

const ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/productos", label: "Productos", icon: Package },
  { href: "/admin/inventario", label: "Inventario", icon: Boxes },
  { href: "/admin/pedidos", label: "Pedidos", icon: ClipboardList },
  { href: "/admin/clientes", label: "Clientes", icon: Users },
  { href: "/admin/compras", label: "Compras", icon: ShoppingCart },
  { href: "/admin/finanzas", label: "Finanzas", icon: Wallet },
  { href: "/admin/entregas", label: "Entregas", icon: Truck },
];

function BotonSalir() {
  return (
    <form action={salirAccion}>
      <button type="submit" className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-cream hover:bg-white/10">
        <LogOut size={18} />
        Salir
      </button>
    </form>
  );
}

function isActive(path, href) {
  return href === "/admin" ? path === "/admin" : path.startsWith(href);
}

export default function AdminShell({ children, rol }) {
  const path = usePathname() || "";
  const [open, setOpen] = useState(false);

  if (path.startsWith("/admin/login") || path.startsWith("/admin/cambiar-clave")) return <><Toaster position="top-center" richColors />{children}</>;

  const items = [
    ...ITEMS,
    ...(rol === "admin" ? [{ href: "/admin/usuarios", label: "Usuarios", icon: UserCog }] : []),
    { href: "/admin/cuenta", label: "Mi cuenta", icon: KeyRound },
  ];
  const links = items.map((it) => {
    const Icon = it.icon;
    const on = isActive(path, it.href);
    return (
      <Link
        key={it.href}
        href={it.href}
        onClick={() => setOpen(false)}
        className={
          "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm " +
          (on ? "bg-honey text-white" : "text-cream hover:bg-white/10")
        }
      >
        <Icon size={18} />
        {it.label}
      </Link>
    );
  });

  return (
    <div className="min-h-screen bg-cream md:flex">
      <Toaster position="top-center" richColors />
      <aside className="hidden md:flex md:w-56 md:flex-col md:gap-1 bg-forest p-3 md:fixed md:inset-y-0">
        <div className="px-3 py-4 font-serif text-lg text-cream">Elixir Admin</div>
        {links}
        <div className="mt-auto"><BotonSalir /></div>
        <Link href="/" className="px-3 py-2 text-xs text-cream/70 hover:text-cream">
          Ver tienda
        </Link>
      </aside>

      <div className="md:hidden sticky top-0 z-40 bg-forest text-cream">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="font-serif text-lg">Elixir Admin</span>
          <button onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
        {open && (
          <nav className="flex flex-col gap-1 px-3 pb-3">
            {links}
            <BotonSalir />
            <Link href="/" className="px-3 py-2 text-xs text-cream/70">Ver tienda</Link>
          </nav>
        )}
      </div>

      <div className="flex-1 p-4 md:ml-56 md:p-8">{children}</div>
    </div>
  );
}
