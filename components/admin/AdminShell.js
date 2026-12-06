"use client";

import { useState } from "react";
import Link from "next/link";
import { Toaster } from "sonner";
import { usePathname } from "next/navigation";
import { salirAccion } from "../../app/admin/cambiar-clave/actions";
import {
  LayoutDashboard, Package, Boxes, ClipboardList, Users, ShoppingCart,
  Wallet, UserCog, KeyRound, LogOut, MoreHorizontal, X, ShoppingBag, Settings,
} from "lucide-react";

const GRUPOS = [
  { t: "Ventas", items: [
    { href: "/admin/venta-rapida", label: "Venta rapida", icon: ShoppingBag },
    { href: "/admin/pedidos", label: "Pedidos", icon: ClipboardList },
    { href: "/admin/clientes", label: "Clientes", icon: Users },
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
      <button
        type="submit"
        className="flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 text-sm text-cream/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-honey"
      >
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
        aria-current={on ? "page" : undefined}
        onClick={cerrar ? () => setMas(false) : undefined}
        className={
          "relative flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-honey " +
          (on ? "bg-white/10 font-semibold text-white" : "text-cream/75 hover:bg-white/10 hover:text-white")
        }
      >
        {on && <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r bg-honey" />}
        <Icon size={18} className={on ? "text-honey" : ""} />
        {it.label}
      </Link>
    );
  };

  const menu = (cerrar) => (
    <>
      {link({ href: "/admin", label: "Dashboard", icon: LayoutDashboard }, cerrar)}
      {grupos.map((g) => (
        <div key={g.t} className="mt-4">
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-cream/50">{g.t}</p>
          <div className="space-y-0.5">{g.items.map((it) => link(it, cerrar))}</div>
        </div>
      ))}
    </>
  );

  const inicial = (nombre || "U").trim().charAt(0).toUpperCase();

  const cabecera = (
    <div className="flex min-w-0 flex-1 items-center gap-3 px-3 py-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-honey text-base font-bold text-white">
        {inicial}
      </div>
      <div className="min-w-0">
        <p className="font-serif text-lg leading-tight text-cream">Elixir Admin</p>
        <p className="mt-0.5 truncate text-xs text-cream/70">{nombre || "Usuario"} · {rol === "admin" ? "Administrador" : "Personal"}</p>
      </div>
    </div>
  );

  const masActivo = !INFERIOR.some((i) => isActive(path, i.href));

  const itemInferior = (on, Icon, label) => (
    <>
      <span className={"flex h-7 w-12 items-center justify-center rounded-full transition-colors " + (on ? "bg-white/15" : "")}>
        <Icon size={20} className={on ? "text-honey" : ""} />
      </span>
      {label}
    </>
  );

  return (
    <div className="min-h-screen bg-cream md:flex">
      <Toaster position="top-center" richColors />
      <aside className="hidden overflow-y-auto bg-slate-900 p-3 md:fixed md:inset-y-0 md:flex md:w-60 md:flex-col">
        <div className="flex border-b border-white/10">{cabecera}</div>
        <div className="mt-2">{menu(false)}</div>
        <div className="mt-auto border-t border-white/10 pt-3">
          <BotonSalir />
          <Link href="/" className="block px-3 py-2 text-xs text-cream/70 hover:text-cream">Ver tienda</Link>
        </div>
      </aside>

      <div className="min-w-0 flex-1 p-4 pb-24 md:ml-60 md:p-8 md:pb-8">{children}</div>

      <nav className="fixed inset-x-0 bottom-0 z-40 flex min-h-[56px] border-t border-white/10 bg-slate-900 md:hidden">
        {INFERIOR.map((it) => {
          const on = isActive(path, it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={on ? "page" : undefined}
              className={"flex flex-1 flex-col items-center justify-center gap-0.5 pb-1 pt-1.5 text-[11px] font-medium " + (on ? "text-white" : "text-cream/70")}
            >
              {itemInferior(on, it.icon, it.label)}
            </Link>
          );
        })}
        <button
          onClick={() => setMas(true)}
          aria-expanded={mas}
          className={"flex flex-1 flex-col items-center justify-center gap-0.5 pb-1 pt-1.5 text-[11px] font-medium " + (masActivo ? "text-white" : "text-cream/70")}
        >
          {itemInferior(masActivo, MoreHorizontal, "Mas")}
        </button>
      </nav>

      {mas && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMas(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[80vh] overflow-y-auto rounded-t-3xl bg-slate-900 p-3 pb-6">
            <div className="mx-auto mb-1 h-1 w-10 rounded-full bg-white/20" />
            <div className="flex items-center justify-between border-b border-white/10">
              {cabecera}
              <button onClick={() => setMas(false)} aria-label="Cerrar" className="flex h-11 w-11 items-center justify-center rounded-full text-cream hover:bg-white/10"><X size={22} /></button>
            </div>
            <div className="mt-2">{menu(true)}</div>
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
