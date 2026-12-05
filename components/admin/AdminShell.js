"use client";
import { useState } from "react";
import Link from "next/link";
import { Toaster } from "sonner";
import { usePathname } from "next/navigation";
import { salirAccion } from "../../app/admin/cambiar-clave/actions";
import {
  LayoutDashboard, Package, Boxes, ClipboardList, Users, ShoppingCart,
  Wallet, Truck, UserCog, KeyRound, LogOut, MoreHorizontal, X, ShoppingBag, Settings,
} from "lucide-react";

const GRUPOS = [
  { t: "Ventas", items: [
    { href: "/admin/venta-rapida", label: "Venta rapida", icon: ShoppingBag },
    { href: "/admin/pedidos", label: "Pedidos", icon: ClipboardList },
    { href: "/admin/clientes", label: "Clientes", icon: Users },
    { href: "/admin/entregas", label: "Entregas", icon: Truck },
  ] },
  { t: "Inventario", items: [
    { href: "/admin/productos", label: "Productos", icon: Package },
    { href: "/admin/inventario", label: "Inventario", icon: Boxes },
    { href: "/admin/compras", label: "Compras", icon: ShoppingCart },
  ] },
  { t: "Finanzas", items: [
    { href: "/admin/finanzas", label: "Finanzas", icon: Wallet },
  ] },
];

const INFERIOR = [
  { href: "/admin", label: "Inicio", icon: LayoutDashboard },
  { href: "/admin/pedidos", label: "Pedidos", icon: ClipboardList },
  { href: "/admin/inventario", label: "Inventario", icon: Boxes },
  { href: "/admin/productos", label: "Productos", icon: Package },
];

function isActive(path, href) {
  return href === "/admin" ? path === "/admin" : path.startsWith(href);
}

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

export default function AdminShell({ children, rol, nombre }) {
  const path = usePathname() || "";
  const [mas, setMas] = useState(false);

  if (path.startsWith("/admin/login") || path.startsWith("/admin/cambiar-clave")) {
    return <><Toaster position="top-center" richColors />{children}</>;
  }

  const sistema = [
    ...(rol === "admin" ? [{ href: "/admin/usuarios", label: "Usuarios", icon: UserCog }, { href: "/admin/configuracion", label: "Configuracion", icon: Settings }] : []),
    { href: "/admin/cuenta", label: "Mi cuenta", icon: KeyRound },
  ];
  const grupos = [...GRUPOS, { t: "Sistema", items: sistema }];

  const link = (it, cerrar) => {
    const Icon = it.icon;
    const on = isActive(path, it.href);
    return (
      <Link
        key={it.href}
        href={it.href}
        onClick={cerrar ? () => setMas(false) : undefined}
        className={"flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm " + (on ? "bg-honey text-white" : "text-cream hover:bg-white/10")}
      >
        <Icon size={18} />
        {it.label}
      </Link>
    );
  };

  const menu = (cerrar) => (
    <>
      {link({ href: "/admin", label: "Dashboard", icon: LayoutDashboard }, cerrar)}
      {grupos.map((g) => (
        <div key={g.t} className="mt-3">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-cream/50">{g.t}</p>
          {g.items.map((it) => link(it, cerrar))}
        </div>
      ))}
    </>
  );

  const cabecera = (
    <div className="px-3 py-4">
      <p className="font-serif text-lg text-cream">Elixir Admin</p>
      <p className="mt-1 text-xs text-cream/70">{nombre || "Usuario"} · {rol === "admin" ? "Administrador" : "Personal"}</p>
    </div>
  );

  const masActivo = !INFERIOR.some((i) => isActive(path, i.href));

  return (
    <div className="min-h-screen bg-cream md:flex">
      <Toaster position="top-center" richColors />
      <aside className="hidden overflow-y-auto bg-forest p-3 md:fixed md:inset-y-0 md:flex md:w-60 md:flex-col">
        {cabecera}
        {menu(false)}
        <div className="mt-auto pt-4">
          <BotonSalir />
          <Link href="/" className="block px-3 py-2 text-xs text-cream/70 hover:text-cream">Ver tienda</Link>
        </div>
      </aside>

      <div className="flex-1 p-4 pb-24 md:ml-60 md:p-8 md:pb-8">{children}</div>

      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-white/10 bg-forest md:hidden">
        {INFERIOR.map((it) => {
          const Icon = it.icon;
          const on = isActive(path, it.href);
          return (
            <Link key={it.href} href={it.href} className={"flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] " + (on ? "text-honey" : "text-cream/80")}>
              <Icon size={20} />
              {it.label}
            </Link>
          );
        })}
        <button onClick={() => setMas(true)} className={"flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] " + (masActivo ? "text-honey" : "text-cream/80")}>
          <MoreHorizontal size={20} />
          Mas
        </button>
      </nav>

      {mas && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMas(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[80vh] overflow-y-auto rounded-t-2xl bg-forest p-3 pb-6">
            <div className="flex items-center justify-between">
              {cabecera}
              <button onClick={() => setMas(false)} aria-label="Cerrar" className="p-2 text-cream"><X size={22} /></button>
            </div>
            {menu(true)}
            <div className="mt-4 border-t border-white/10 pt-3">
              <BotonSalir />
              <Link href="/" className="block px-3 py-2 text-xs text-cream/70">Ver tienda</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
