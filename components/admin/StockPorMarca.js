"use client";
import { useState } from "react";

const SIN = "Sin marca";

export default function StockPorMarca({ stock, marcas }) {
  const [tab, setTab] = useState("Todos");
  const items = stock.map((s) => {
    const pedido = s.modalidad !== "stock" && s.modalidad !== "hybrid";
    const sin = s.modalidad === "stock" && s.stock === 0;
    const bajo = !pedido && !sin && s.minimo > 0 && s.stock <= s.minimo;
    return { ...s, marca: s.marca || SIN, pedido, sin, bajo };
  });
  const de = (t) => (t === "Todos" ? items : items.filter((s) => s.marca === t));
  const lista = [...de(tab)].sort((a, b) => b.sin - a.sin || b.bajo - a.bajo);

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto p-1">
        {["Todos", ...marcas, SIN].map((t) => {
          const agotados = de(t).filter((s) => s.sin).length;
          return (
            <button key={t} type="button" onClick={() => setTab(t)} aria-pressed={tab === t}
              className={"min-h-[44px] shrink-0 rounded-full border px-4 text-sm font-semibold " + (tab === t ? "border-forest bg-forest text-white" : "border-beige-dark bg-white text-coffee")}>
              {t} ({de(t).length})
              {agotados > 0 && <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">{agotados} agotados</span>}
            </button>
          );
        })}
      </div>
      {lista.length === 0 && <p className="p-4 text-sm text-coffee/60">No hay productos aquí todavía.</p>}
      <ul className="divide-y divide-beige-dark text-sm text-coffee">
        {lista.map((s) => (
          <li key={s.id} className="flex min-h-[44px] items-center gap-3 px-2 py-2">
            <span className={"h-2.5 w-2.5 shrink-0 rounded-full " + (s.sin ? "bg-red-500" : s.bajo ? "bg-amber-500" : "bg-green-500")} />
            <div className="min-w-0 flex-1">
              <p className="truncate">{s.producto}</p>
              {s.minimo > 0 && <p className="text-xs text-coffee/60">Avisar bajo {s.minimo}</p>}
            </div>
            <span className={"font-bold " + (s.sin ? "text-red-700" : s.bajo ? "text-amber-800" : "text-forest")}>{s.pedido ? "Por pedido" : s.stock}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
