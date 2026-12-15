"use client";
import { useState } from "react";

export default function FinanzasTabs({ resumen, gastos, marcas, nGastos, nMarcas }) {
  const [tab, setTab] = useState("resumen");
  const tabs = [
    ["resumen", "Resumen", 0],
    ["gastos", "Gastos", nGastos],
    ["marcas", "Marcas", nMarcas],
  ];
  return (
    <div className="space-y-4">
      <div role="tablist" className="grid grid-cols-3 gap-1 rounded-2xl bg-beige p-1">
        {tabs.map(([id, texto, n]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={"min-h-[44px] rounded-xl px-2 text-sm font-bold transition " + (tab === id ? "bg-white text-forest shadow-sm" : "text-coffee/70")}
          >
            {texto}
            {n ? <span className="ml-1 text-xs font-semibold text-coffee/50">{n}</span> : null}
          </button>
        ))}
      </div>
      <div className={tab === "resumen" ? "space-y-4" : "hidden"}>{resumen}</div>
      <div className={tab === "gastos" ? "space-y-4" : "hidden"}>{gastos}</div>
      <div className={tab === "marcas" ? "space-y-4" : "hidden"}>{marcas}</div>
    </div>
  );
}
