"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Toaster } from "sonner";
import { usePathname, useRouter } from "next/navigation";
import { salirAccion } from "../../app/admin/cambiar-clave/actions";
import Campana from "./Campana";
import {
  LayoutDashboard, Package, Boxes, ClipboardList, Users, ShoppingCart,
  Wallet, UserCog, KeyRound, LogOut, Menu as IconoMenu, X, ShoppingBag, Settings, ExternalLink,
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

const BARRA = [
  { href: "/admin", label: "Inicio", icon: LayoutDashboard },
  { href: "/admin/pedidos", label: "Pedidos", icon: ClipboardList },
];
const BARRA_DER = [
  { href: "/admin/productos", label: "Productos", icon: Package },
];
const VENDER = { href: "/admin/venta-rapida", label: "Vender", icon: ShoppingBag };

function isActive(path, href) {
  return href === "/admin" ? path === "/admin" : path.startsWith(href);
}

function BotonSalir({ claro }) {
  return (
    <form action={salirAccion}>
      <button
        type="submit"
        className={
          "flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-honey " +
          (claro ? "text-coffee hover:bg-beige" : "text-cream/75 hover:bg-white/10 hover:text-white")
        }
      >
        <LogOut size={18} />
        Salir
      </button>
    </form>
  );
}

function Cabecera({ claro, inicial, nombre, rol }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 px-3 py-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-honey text-base font-bold text-white">
        {inicial}
      </div>
      <div className="min-w-0">
        <p className={"font-serif text-lg leading-tight " + (claro ? "text-coffee-dark" : "text-cream")}>Elixir Admin</p>
        <p className={"mt-0.5 truncate text-xs " + (claro ? "text-coffee" : "text-cream/70")}>{nombre || "Usuario"} · {rol === "admin" ? "Administrador" : "Personal"}</p>
      </div>
    </div>
  );
}

export default function AdminShell({ children, rol, nombre, avisos = [] }) {
  const path = usePathname() || "";
  const [mas, setMas] = useState(false);
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => {
      if (document.hidden) return;
      if (path.startsWith("/admin/login") || path.startsWith("/admin/cambiar-clave")) return;
      router.refresh();
    }, 60000);
    return () => clearInterval(t);
  }, [router, path]);

  if (path.startsWith("/admin/login") || path.startsWith("/admin/cambiar-clave")) {
    return <><Toaster position="top-center" richColors />{children}</>;
  }

  const sistema = [
    ...(rol === "admin" ? [{ href: "/admin/usuarios", label: "Usuarios", icon: UserCog }, { href: "/admin/configuracion", label: "Configuracion", icon: Settings }] : []),
    { href: "/admin/cuenta", label: "Mi cuenta", icon: KeyRound },
  ];
  const grupos = [...GRUPOS, { t: "Sistema", items: sistema }];

  const link = (it) => {
    const Icon = it.icon;
    const on = isActive(path, it.href);
    return (
      <Link
        key={it.href}
        href={it.href}
        aria-current={on ? "page" : undefined}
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

  const menu = () => (
    <>
      {link({ href: "/admin", label: "Dashboard", icon: LayoutDashboard })}
      {grupos.map((g) => (
        <div key={g.t} className="mt-4">
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-cream/50">{g.t}</p>
          <div className="space-y-0.5">{g.items.map((it) => link(it))}</div>
        </div>
      ))}
    </>
  );

  const baldosa = (it) => {
    const Icon = it.icon;
    const on = isActive(path, it.href);
    return (
      <Link
        key={it.href}
        href={it.href}
        onClick={() => setMas(false)}
        aria-current={on ? "page" : undefined}
        className={
          "flex min-h-[84px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-1 text-center text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest " +
          (on ? "border-forest bg-forest/10 text-forest" : "border-beige-dark bg-cream text-coffee-dark")
        }
      >
        <Icon size={24} className={on ? "text-forest" : "text-coffee"} />
        {it.label}
      </Link>
    );
  };

  const inicial = (nombre || "U").trim().charAt(0).toUpperCase();

  const enBarra = [...BARRA, VENDER, ...BARRA_DER];
  const menuActivo = !enBarra.some((i) => isActive(path, i.href));
  const venderActivo = isActive(path, VENDER.href);

  const tab = (on) =>
    "flex flex-1 flex-col items-center justify-center gap-0.5 pb-1 pt-1.5 text-[11px] font-medium focus-visible:outline-none " +
    (on ? "text-forest" : "text-coffee/70");

  const icono = (on, Icon, label) => (
    <>
      <span className={"flex h-7 w-12 items-center justify-center rounded-full transition-colors " + (on ? "bg-forest/10" : "")}>
        <Icon size={20} />
      </span>
      {label}
    </>
  );

  const tabLink = (it) => {
    const on = isActive(path, it.href);
    return (
      <Link key={it.href} href={it.href} aria-current={on ? "page" : undefined} className={tab(on)}>
        {icono(on, it.icon, it.label)}
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-cream md:flex">
      <Toaster position="top-center" richColors />
      <aside className="hidden overflow-y-auto bg-slate-900 p-3 md:fixed md:inset-y-0 md:flex md:w-60 md:flex-col">
        <div className="flex border-b border-white/10"><Cabecera claro={false} inicial={inicial} nombre={nombre} rol={rol} /></div>
        <div className="mt-2">{menu()}</div>
        <div className="mt-auto border-t border-white/10 pt-3">
          <BotonSalir claro={false} />
          <Link href="/" className="block px-3 py-2 text-xs text-cream/70 hover:text-cream">Ver tienda</Link>
        </div>
      </aside>

      <div className="min-w-0 flex-1 md:ml-60">
        <header className="sticky top-0 z-30 flex min-h-[56px] items-center gap-3 bg-slate-900 px-3 md:hidden" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
          <button type="button" onClick={() => setMas(true)} aria-label="Abrir menu" aria-expanded={mas} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-honey"><IconoMenu size={24} /></button>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-honey text-sm font-bold text-white">{inicial}</div>
          <div className="min-w-0 flex-1">
            <p className="font-serif text-base leading-tight text-cream">Elixir Admin</p>
            <p className="truncate text-xs text-cream/70">{nombre || "Usuario"} · {rol === "admin" ? "Administrador" : "Personal"}</p>
          </div>
          <Campana avisos={avisos} oscuro />
          <Link href="/" aria-label="Ver tienda" className="flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-honey"><ExternalLink size={22} /></Link>
        </header>
        <div className="hidden justify-end px-8 pt-4 md:flex"><Campana avisos={avisos} /></div>
        <div className="p-4 pb-24 md:p-8 md:pb-8 md:pt-2">{children}</div>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 flex min-h-[56px] border-t border-beige-dark bg-white md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        {BARRA.map(tabLink)}
        <Link
          href={VENDER.href}
          aria-current={venderActivo ? "page" : undefined}
          className={"relative flex flex-1 flex-col items-center justify-end pb-1 text-[11px] font-semibold focus-visible:outline-none " + (venderActivo ? "text-forest" : "text-coffee/70")}
        >
          <span className="absolute -top-5 left-1/2 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full bg-forest text-white shadow-lg ring-4 ring-white">
            <ShoppingBag size={22} />
          </span>
          {VENDER.label}
        </Link>
        {BARRA_DER.map(tabLink)}
      </nav>

      {mas && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMas(false)} />
          <div
            className="absolute inset-y-0 left-0 w-[88%] max-w-sm overflow-y-auto bg-white p-4 shadow-2xl"
            style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom, 0px))" }}
          >
            <div className="flex items-center justify-between border-b border-beige-dark">
              <Cabecera claro={true} inicial={inicial} nombre={nombre} rol={rol} />
              <button onClick={() => setMas(false)} aria-label="Cerrar" className="flex h-11 w-11 items-center justify-center rounded-full text-coffee hover:bg-beige"><X size={22} /></button>
            </div>
            <div className="mt-3 space-y-4">
              {grupos.map((g) => (
                <div key={g.t}>
                  <p className="px-1 pb-2 text-[11px] font-semibold uppercase tracking-wider text-coffee/70">{g.t}</p>
                  <div className="grid grid-cols-3 gap-2">{g.items.map((it) => baldosa(it))}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 border-t border-beige-dark pt-3">
              <BotonSalir claro={true} />
              <Link href="/" className="block px-3 py-2 text-sm text-coffee">Ver tienda</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
