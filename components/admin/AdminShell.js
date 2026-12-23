"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Toaster } from "sonner";
import { usePathname, useRouter } from "next/navigation";
import { salirAccion } from "../../app/admin/cambiar-clave/actions";
import Campana from "./Campana";
import {
  LayoutDashboard, Package, Boxes, ClipboardList, Users, ShoppingCart,
  Wallet, LogOut, Menu as IconoMenu, X, ShoppingBag, Settings, ExternalLink,
} from "lucide-react";

const GRUPOS = [
  { t: "Ventas", items: [
    { href: "/admin/venta-rapida", label: "Vender", icon: ShoppingBag },
    { href: "/admin/pedidos", label: "Pedidos", icon: ClipboardList },
    { href: "/admin/clientes", label: "Clientes", icon: Users },
  ] },
  { t: "Inventario", items: [
    { href: "/admin/productos", label: "Productos", icon: Package },
    { href: "/admin/inventario", label: "Inventario", icon: Boxes },
    { href: "/admin/compras", label: "Compras", icon: ShoppingCart },
  ] },
  { t: "Finanzas", items: [
    { href: "/admin/finanzas", label: "Mis cuentas", icon: Wallet },
  ] },
];

const BARRA = [
  { href: "/admin", label: "Inicio", icon: LayoutDashboard },
  { href: "/admin/pedidos", label: "Pedidos", icon: ClipboardList },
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
          (claro ? "text-coffee hover:bg-beige" : "text-white/70 hover:bg-white/10 hover:text-white")}>
        <LogOut size={18} /> Salir
      </button>
    </form>
  );
}

function Avatar({ inicial, size = "md" }) {
  const s = size === "sm" ? "h-8 w-8 text-xs" : "h-9 w-9 text-sm";
  return (
    <div className={"flex shrink-0 items-center justify-center rounded-full bg-forest font-bold text-white " + s}>
      {inicial}
    </div>
  );
}

export default function AdminShell({ children, rol, nombre, avisos = [] }) {
  const path = usePathname() || "";
  const [mas, setMas] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setMas(false);
  }, [path]);

  useEffect(() => {
    if (!mas) return;
    const cerrar = (e) => {
      if (e.key === "Escape") setMas(false);
    };
    document.addEventListener("keydown", cerrar);
    return () => document.removeEventListener("keydown", cerrar);
  }, [mas]);

  useEffect(() => {
    const t = setInterval(() => {
      if (document.hidden) return;
      if (!["/admin", "/admin/pedidos"].includes(path)) return;
      if (document.activeElement?.matches("input, textarea, select, [contenteditable=true]")) return;
      router.refresh();
    }, 60000);
    return () => clearInterval(t);
  }, [router, path]);

  if (path.startsWith("/admin/login") || path.startsWith("/admin/cambiar-clave")) {
    return <><Toaster position="top-center" richColors />{children}</>;
  }

  const sistema = [
    ...(rol === "admin" ? [{ href: "/admin/configuracion", label: "Configuración", icon: Settings }] : []),
  ];
  const grupos = [...GRUPOS, ...(sistema.length ? [{ t: "Sistema", items: sistema }] : [])];
  const actual = grupos.flatMap((g) => g.items.map((it) => ({ ...it, grupo: g.t }))).find((it) => isActive(path, it.href));
  const inicial = (nombre || "U").trim().charAt(0).toUpperCase();

  const sideLink = (it) => {
    const Icon = it.icon;
    const on = isActive(path, it.href);
    return (
      <Link key={it.href} href={it.href} aria-current={on ? "page" : undefined}
        className={"relative flex min-h-[40px] items-center gap-3 rounded-xl px-3 text-[13px] transition-all " +
          (on ? "bg-forest font-semibold text-white shadow-sm" : "text-white/80 hover:bg-white/10 hover:text-white")}>
        <Icon size={18} />
        {it.label}
      </Link>
    );
  };

  const sidebar = () => (
    <>
      {sideLink({ href: "/admin", label: "Inicio", icon: LayoutDashboard })}
      {grupos.map((g) => (
        <div key={g.t} className="mt-5">
          <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-white/60">{g.t}</p>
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


  const tab = (on) =>
    "flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 pb-1 pt-1.5 text-xs font-medium transition-colors " +
    (on ? "font-bold text-forest" : "text-coffee/70");

  const tabLink = (it) => {
    const on = isActive(path, it.href);
    const Icon = it.icon;
    return (
      <Link key={it.href} href={it.href} aria-current={on ? "page" : undefined} className={tab(on)}>
        <span className={"flex h-7 w-12 items-center justify-center rounded-full transition-colors " + (on ? "bg-forest text-white" : "")}>
          <Icon size={20} />
        </span>
        {it.label}
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-[#eef2f6] md:flex">
      <Toaster position="top-center" richColors />

      {/* ── Sidebar desktop ── */}
      <aside className="hidden overflow-y-auto bg-forest-dark p-3 md:fixed md:inset-y-0 md:flex md:w-56 md:flex-col">
        <div className="flex items-center gap-3 border-b border-white/10 px-3 py-4">
          <Avatar inicial={inicial} />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white">Elixir Natural</p>
            <p className="truncate text-xs text-white/70">{nombre || "Usuario"}</p>
          </div>
        </div>
        <div className="mt-3 flex-1">{sidebar()}</div>
        <div className="border-t border-white/10 pt-2">
          <BotonSalir claro={false} />
          <Link href="/" className="flex items-center gap-2 px-3 py-2 text-xs text-white/70 hover:text-white">
            <ExternalLink size={14} /> Ver tienda
          </Link>
        </div>
      </aside>

      {/* ── Contenido ── */}
      <div className="min-w-0 flex-1 md:ml-56">
        {/* Header mobile */}
        <header className="sticky top-0 z-30 flex min-h-[52px] items-center gap-3 bg-forest-dark px-3 md:hidden" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white">Elixir Natural</p>
          </div>
          <Campana avisos={avisos} oscuro />

        </header>

        {/* Barra de arriba en PC: dice donde estas */}
        <div className="sticky top-0 z-30 hidden min-h-[56px] items-center justify-between border-b border-beige-dark bg-white px-8 md:flex">
          <p className="text-sm text-coffee/70">
            {actual && actual.grupo !== actual.label && <>{actual.grupo} <span aria-hidden="true" className="px-1">›</span> </>}
            <span className="font-semibold text-coffee-dark">{actual?.label || "Inicio"}</span>
          </p>
          <Campana avisos={avisos} />
        </div>
        <div className="p-4 pb-24 md:p-8 md:pt-6">{children}</div>
      </div>

      {/* ── Bottom nav mobile ── */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex min-h-[56px] border-t border-beige-dark bg-white shadow-[0_-2px_10px_rgb(15_23_42/0.08)] md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
        {BARRA.map(tabLink)}
        {tabLink(VENDER)}
        <button
          type="button"
          onClick={() => setMas(true)}
          aria-label="Más opciones"
          aria-expanded={mas}
          className={tab(mas)}
        >
          <span className="flex h-7 w-12 items-center justify-center rounded-full">
            <IconoMenu size={20} />
          </span>
          Más
        </button>
      </nav>

      {/* ── Drawer mobile ── */}
      {mas && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Más opciones del negocio">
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
                  <div className="grid grid-cols-2 gap-2">{g.items.map(baldosa)}</div>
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
