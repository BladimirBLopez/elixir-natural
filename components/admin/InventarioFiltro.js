"use client";
import { useState } from "react";
import { Search } from "lucide-react";

export default function InventarioFiltro({ productos }) {
  const [q, setQ] = useState("");

  const filtrados = productos.filter((p) => {
    if (!q) return true;
    return (p.producto + " " + p.label).toLowerCase().includes(q.toLowerCase());
  });

  return (
    <div>
      <div className="p-3 border-b border-beige-dark">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-coffee/30" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar producto..."
            className="min-h-[44px] w-full rounded-xl border-2 border-beige-dark bg-cream pl-9 pr-3 text-sm font-medium focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest/20"
          />
        </div>
      </div>

      <div className="divide-y divide-beige-dark">
        {filtrados.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-coffee/40">No se encontró nada</p>
        )}
        {filtrados.map((p) => {
          const agotado = p.stock === 0 && !["make_to_order","scheduled"].includes(p.modalidad);
          const bajo = p.min_stock > 0 && p.stock <= p.min_stock;
          return (
            <div key={p.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-bold text-forest-dark text-sm truncate">{p.producto}</p>
                <p className="text-xs text-coffee/40">{p.label}</p>
              </div>
              <span className={"text-xl font-bold " + (agotado ? "text-red-600" : bajo ? "text-amber-600" : "text-forest")}>
                {p.stock}
              </span>
              {agotado && <span className="text-[10px] font-bold bg-red-100 text-red-700 rounded-full px-2 py-0.5">Sin stock</span>}
              {bajo && !agotado && <span className="text-[10px] font-bold bg-amber-100 text-amber-700 rounded-full px-2 py-0.5">Bajo</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
