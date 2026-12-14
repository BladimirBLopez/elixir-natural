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
    { href: "/admin/venta-rapida", label: "Venta rápida", icon: ShoppingBag },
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
      <button type="submit"
        className={"flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-sm transition-all " +
          (claro ? "text-coffee hover:bg-beige" : "text-slate-400 hover:bg-white/10 hover:text-white")}>
        <LogOut size={18} /> Salir
      </button>
    </form>
  );
}

function Avatar({ inicial, size = "md" }) {
  const s = size === "sm" ? "h-8 w-8 text-xs" : "h-9 w-9 text-sm";
  return (
    <div className={"flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal-400 to-teal-600 font-bold text-white " + s}>
      {inicial}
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
    ...(rol === "admin" ? [{ href: "/admin/usuarios", label: "Usuarios", icon: UserCog }, { href: "/admin/configuracion", label: "Configuración", icon: Settings }] : []),
    { href: "/admin/cuenta", label: "Mi cuenta", icon: KeyRound },
  ];
  const grupos = [...GRUPOS, { t: "Sistema", items: sistema }];
  const inicial = (nombre || "U").trim().charAt(0).toUpperCase();

  const sideLink = (it) => {
    const Icon = it.icon;
    const on = isActive(path, it.href);
    return (
      <Link key={it.href} href={it.href} aria-current={on ? "page" : undefined}
        className={"relative flex min-h-[40px] items-center gap-3 rounded-xl px-3 text-[13px] transition-all " +
          (on ? "bg-white/10 font-semibold text-white" : "text-slate-400 hover:bg-white/8 hover:text-slate-200")}>
        {on && <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r bg-teal-400" />}
        <Icon size={17} className={on ? "text-teal-400" : ""} />
        {it.label}
      </Link>
    );
  };

  const sidebar = () => (
    <>
      {sideLink({ href: "/admin", label: "Dashboard", icon: LayoutDashboard })}
      {grupos.map((g) => (
        <div key={g.t} className="mt-5">
          <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">{g.t}</p>
          <div className="space-y-0.5">{g.items.map(sideLink)}</div>
        </div>
      ))}
    </>
  );

  const baldosa = (it) => {
    const Icon = it.icon;
    const on = isActive(path, it.href);
    return (
      <Link key={it.href} href={it.href} onClick={() => setMas(false)} aria-current={on ? "page" : undefined}
        className={"flex min-h-[80px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-1 text-center text-xs font-medium transition-all " +
          (on ? "border-forest bg-forest/8 text-forest" : "border-beige-dark bg-cream text-coffee-dark hover:border-forest/30")}>
        <Icon size={22} className={on ? "text-forest" : "text-coffee/70"} />
        {it.label}
      </Link>
    );
  };

  const enBarra = [...BARRA, VENDER, ...BARRA_DER];
  const venderActivo = isActive(path, VENDER.href);

  const tab = (on) =>
    "flex flex-1 flex-col items-center justify-center gap-0.5 pb-1 pt-1.5 text-[11px] font-medium transition-colors " +
    (on ? "text-forest" : "text-coffee/50");

  const tabLink = (it) => {
    const on = isActive(path, it.href);
    const Icon = it.icon;
    return (
      <Link key={it.href} href={it.href} aria-current={on ? "page" : undefined} className={tab(on)}>
        <span className={"flex h-7 w-12 items-center justify-center rounded-full transition-colors " + (on ? "bg-forest/10" : "")}>
          <Icon size={20} />
        </span>
        {it.label}
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-cream md:flex">
      <Toaster position="top-center" richColors />

      {/* ── Sidebar desktop ── */}
      <aside className="hidden overflow-y-auto bg-slate-900 p-3 md:fixed md:inset-y-0 md:flex md:w-56 md:flex-col">
        <div className="flex items-center gap-3 border-b border-white/10 px-3 py-4">
          <Avatar inicial={inicial} />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white">Elixir Admin</p>
            <p className="truncate text-xs text-slate-400">{nombre || "Usuario"}</p>
          </div>
        </div>
        <div className="mt-3 flex-1">{sidebar()}</div>
        <div className="border-t border-white/10 pt-2">
          <BotonSalir claro={false} />
          <Link href="/" className="flex items-center gap-2 px-3 py-2 text-xs text-slate-500 hover:text-slate-300">
            <ExternalLink size={14} /> Ver tienda
          </Link>
        </div>
      </aside>

      {/* ── Contenido ── */}
      <div className="min-w-0 flex-1 md:ml-56">
        {/* Header mobile */}
        <header className="sticky top-0 z-30 flex min-h-[52px] items-center gap-3 bg-slate-900 px-3 md:hidden" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
          <button type="button" onClick={() => setMas(true)} aria-label="Menú" className="flex h-10 w-10 items-center justify-center rounded-xl text-white hover:bg-white/10">
            <IconoMenu size={22} />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white">Elixir Admin</p>
          </div>
          <Campana avisos={avisos} oscuro />
          <Link href="/" aria-label="Ver tienda" className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-white/10">
            <ExternalLink size={20} />
          </Link>
        </header>

        <div className="hidden justify-end px-8 pt-4 md:flex"><Campana avisos={avisos} /></div>
        <div className="p-4 pb-24 md:p-8 md:pb-8 md:pt-2">{children}</div>
      </div>

      {/* ── Bottom nav mobile ── */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex min-h-[56px] border-t border-beige-dark bg-white/95 backdrop-blur-sm md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
        {BARRA.map(tabLink)}
        <Link href={VENDER.href} aria-current={venderActivo ? "page" : undefined}
          className={"relative flex flex-1 flex-col items-center justify-end pb-1 text-[11px] font-semibold " + (venderActivo ? "text-forest" : "text-coffee/50")}>
          <span className="absolute -top-5 left-1/2 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full bg-forest text-white shadow-lg shadow-forest/25 ring-4 ring-white">
            <ShoppingBag size={22} />
          </span>
          {VENDER.label}
        </Link>
        {BARRA_DER.map(tabLink)}
      </nav>

      {/* ── Drawer mobile ── */}
      {mas && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setMas(false)} />
          <div className="absolute inset-y-0 left-0 w-[85%] max-w-sm overflow-y-auto bg-white shadow-2xl"
            style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom, 0px))" }}>
            <div className="flex items-center justify-between border-b border-beige-dark p-4">
              <div className="flex items-center gap-3">
                <Avatar inicial={inicial} size="sm" />
                <div>
                  <p className="text-sm font-semibold text-coffee-dark">{nombre || "Usuario"}</p>
                  <p className="text-xs text-coffee/60">{rol === "admin" ? "Administrador" : "Personal"}</p>
                </div>
              </div>
              <button onClick={() => setMas(false)} aria-label="Cerrar" className="flex h-10 w-10 items-center justify-center rounded-xl text-coffee hover:bg-beige">
                <X size={20} />
              </button>
            </div>
            <div className="p-4 space-y-5">
              {grupos.map((g) => (
                <div key={g.t}>
                  <p className="px-1 pb-2 text-[10px] font-semibold uppercase tracking-widest text-coffee/50">{g.t}</p>
                  <div className="grid grid-cols-3 gap-2">{g.items.map(baldosa)}</div>
                </div>
              ))}
            </div>
            <div className="border-t border-beige-dark p-4">
              <BotonSalir claro={true} />
              <Link href="/" onClick={() => setMas(false)} className="flex items-center gap-2 px-3 py-2 text-sm text-coffee/60">
                <ExternalLink size={14} /> Ver tienda
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
