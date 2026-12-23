"use client";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, AlertTriangle, CheckCircle2, ChevronRight, X } from "lucide-react";

export default function Campana({ avisos = [], oscuro = false }) {
  const [abierto, setAbierto] = useState(false);
  const path = usePathname();
  useEffect(() => { setAbierto(false); }, [path]);

  const orden = [...avisos].sort((a, b) => Number(b.rojo) - Number(a.rojo));
  const rojos = avisos.filter((a) => a.rojo).length;
  const urgentes = avisos.filter((a) => a.rojo);
  const otros = avisos.filter((a) => !a.rojo);
  const fila = (a) => (
    <li key={a.t}>
      <Link href={a.href} className="flex min-h-[56px] items-center gap-3 px-4 py-3 transition-colors hover:bg-beige/50 active:bg-beige">
        <span className={"flex h-10 w-10 shrink-0 items-center justify-center rounded-xl " + (a.rojo ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-600")}>
          <AlertTriangle size={20} />
        </span>
        <span className="min-w-0 flex-1 text-[15px] font-medium leading-snug text-coffee-dark">{a.t}</span>
        <ChevronRight size={18} className="shrink-0 text-coffee/40" />
      </Link>
    </li>
  );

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
          <span className={"absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold leading-none text-white ring-2 " + (oscuro ? "ring-forest-dark" : "ring-white")}>
            {rojos > 9 ? "9+" : rojos}
          </span>
        )}
        {rojos === 0 && avisos.length > 0 && (
          <span className={"absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 " + (oscuro ? "ring-forest-dark" : "ring-white")} />
        )}
      </button>

      {abierto && createPortal(
        <div className="tema-admin fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Avisos">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setAbierto(false)} />
          <div
            className="absolute inset-x-0 top-0 max-h-[80vh] overflow-y-auto rounded-b-3xl bg-white shadow-2xl md:inset-x-auto md:right-6 md:top-16 md:w-[26rem] md:rounded-2xl md:border md:border-beige-dark"
            style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
          >
            <div className="flex items-center gap-3 border-b border-beige-dark px-4 py-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest/10 text-forest"><Bell size={20} /></span>
              <div className="min-w-0 flex-1">
                <p className="font-serif text-lg font-bold leading-tight text-forest">Avisos</p>
                <p className="text-xs text-coffee/70">{avisos.length === 0 ? "Todo al día" : rojos > 0 ? rojos + (rojos === 1 ? " urgente" : " urgentes") : "Nada urgente"}</p>
              </div>
              <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar" className="flex h-11 w-11 items-center justify-center rounded-full text-coffee hover:bg-beige"><X size={22} /></button>
            </div>
            {avisos.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-700"><CheckCircle2 size={30} /></span>
                <p className="font-semibold text-forest">Todo en orden</p>
                <p className="text-sm text-coffee/70">No tienes nada pendiente.</p>
              </div>
            ) : (
              <div className="pb-2">
                {urgentes.length > 0 && (
                  <>
                    <p className="px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-red-600">Urgente</p>
                    <ul className="divide-y divide-beige-dark/60">{urgentes.map(fila)}</ul>
                  </>
                )}
                {otros.length > 0 && (
                  <>
                    <p className="px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-amber-700">Para revisar</p>
                    <ul className="divide-y divide-beige-dark/60">{otros.map(fila)}</ul>
                  </>
                )}
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
