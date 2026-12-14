"use client";
import { useState } from "react";
import { ClipboardList, ShoppingBag } from "lucide-react";
import VentaRapida from "./VentaRapida";
import VentasHoy from "./VentasHoy";

export default function VentaRapidaPantalla({ productos, ventas }) {
  const [tab, setTab] = useState("vender");
  const hechas = ventas.filter((v) => v.estado !== "cancelado").length;
  const base = "flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition ";

  return (
    <div className="space-y-4">
      <div className="flex gap-1 rounded-2xl border border-beige-dark bg-white p-1 shadow-sm">
        <button type="button" onClick={() => setTab("vender")} aria-pressed={tab === "vender"} className={base + (tab === "vender" ? "bg-forest text-white" : "text-coffee")}>
          <ShoppingBag size={18} /> Vender
        </button>
        <button type="button" onClick={() => setTab("hoy")} aria-pressed={tab === "hoy"} className={base + (tab === "hoy" ? "bg-forest text-white" : "text-coffee")}>
          <ClipboardList size={18} /> Ventas de hoy
          <span className={"rounded-full px-2 text-xs font-bold " + (tab === "hoy" ? "bg-white/20 text-white" : "bg-beige text-coffee/70")}>{hechas}</span>
        </button>
      </div>
      <div className={tab === "vender" ? "" : "hidden"}><VentaRapida productos={productos} /></div>
      {tab === "hoy" ? <VentasHoy ventas={ventas} /> : null}
    </div>
  );
}
