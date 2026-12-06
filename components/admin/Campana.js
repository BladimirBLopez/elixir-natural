"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, AlertTriangle, CheckCircle2, ChevronRight, X } from "lucide-react";

export default function Campana({ avisos = [], oscuro = false }) {
  const [abierto, setAbierto] = useState(false);
  const path = usePathname();
  useEffect(() => { setAbierto(false); }, [path]);

  const orden = [...avisos].sort((a, b) => Number(b.rojo) - Number(a.rojo));
  const rojos = avisos.filter((a) => a.rojo).length;

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        aria-label={rojos > 0 ? "Avisos, " + rojos + " urgentes" : "Avisos"}
        aria-expanded={abierto}
        className={"relative flex h-11 w-11 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 " + (oscuro ? "text-white hover:bg-white/10 focus-visible:ring-honey" : "text-coffee-dark hover:bg-beige focus-visible:ring-forest")}
      >
        <Bell size={22} />
        {rojos > 0 && (
          <span className={"absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold leading-none text-white ring-2 " + (oscuro ? "ring-slate-900" : "ring-white")}>
            {rojos > 9 ? "9+" : rojos}
          </span>
        )}
        {rojos === 0 && avisos.length > 0 && (
          <span className={"absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 " + (oscuro ? "ring-slate-900" : "ring-white")} />
        )}
      </button>

      {abierto && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Avisos">
          <div className="absolute inset-0 bg-black/40" onClick={() => setAbierto(false)} />
          <div
            className="absolute inset-x-0 bottom-0 max-h-[80vh] overflow-y-auto rounded-t-3xl bg-white p-4 shadow-xl md:inset-x-auto md:bottom-auto md:right-6 md:top-16 md:w-96 md:rounded-2xl md:border md:border-beige-dark"
            style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom, 0px))" }}
          >
            <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-beige-dark md:hidden" />
            <div className="mb-2 flex items-center justify-between">
              <p className="font-serif text-lg font-bold text-forest">Avisos</p>
              <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar" className="flex h-11 w-11 items-center justify-center rounded-full text-coffee hover:bg-beige"><X size={22} /></button>
            </div>
            {orden.length === 0 ? (
              <div className="flex min-h-[56px] items-center gap-3 px-2 py-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700"><CheckCircle2 size={20} /></span>
                <p className="text-sm font-semibold text-forest">Todo en orden</p>
              </div>
            ) : (
              <ul className="divide-y divide-beige-dark text-sm">
                {orden.map((a) => (
                  <li key={a.t}>
                    <Link href={a.href} className="flex min-h-[48px] items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-beige/60">
                      <span className={"flex h-9 w-9 shrink-0 items-center justify-center rounded-full " + (a.rojo ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800")}>
                        <AlertTriangle size={18} />
                      </span>
                      <span className={"min-w-0 flex-1 font-semibold " + (a.rojo ? "text-red-700" : "text-amber-800")}>{a.t}</span>
                      <ChevronRight size={18} className="shrink-0 text-coffee/40" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </>
  );
}
