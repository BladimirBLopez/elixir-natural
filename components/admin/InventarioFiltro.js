"use client";
import { useState } from "react";
import { Search } from "lucide-react";

function estado(p) {
  if (["make_to_order", "scheduled"].includes(p.modalidad)) return { t: "Encargo", cls: "bg-violet-100 text-violet-800" };
  if (p.stock === 0) return { t: "Agotado", cls: "bg-red-100 text-red-800" };
  if (p.minStock > 0 && p.stock <= p.minStock) return { t: "Bajo", cls: "bg-amber-100 text-amber-800" };
  return { t: "OK", cls: "bg-green-100 text-green-800" };
}

const FILTROS = [
  { k: "", t: "Todos" },
  { k: "ok", t: "En stock" },
  { k: "bajo", t: "Bajo" },
  { k: "agotado", t: "Agotado" },
  { k: "encargo", t: "Encargo" },
];

export default function InventarioFiltro({ productos }) {
  const [q, setQ] = useState("");
  const [filtro, setFiltro] = useState("");

  const filtrados = productos.filter((p) => {
    const texto = (p.producto + " " + p.label).toLowerCase();
    if (q && !texto.includes(q.toLowerCase())) return false;
    if (!filtro) return true;
    const e = estado(p);
    if (filtro === "ok") return e.t === "OK";
    if (filtro === "bajo") return e.t === "Bajo";
    if (filtro === "agotado") return e.t === "Agotado";
    if (filtro === "encargo") return e.t === "Encargo";
    return true;
  });

  const contar = (k) => {
    if (!k) return productos.length;
    return productos.filter((p) => {
      const e = estado(p);
      if (k === "ok") return e.t === "OK";
      if (k === "bajo") return e.t === "Bajo";
      if (k === "agotado") return e.t === "Agotado";
      if (k === "encargo") return e.t === "Encargo";
      return false;
    }).length;
  };

  return (
    <div>
      {/* Buscador */}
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

      {/* Filtros */}
      <div className="flex gap-1.5 overflow-x-auto px-3 py-2 border-b border-beige-dark">
        {FILTROS.map((f) => {
          const c = contar(f.k);
          if (c === 0 && f.k) return null;
          const activo = filtro === f.k;
          return (
            <button key={f.k} onClick={() => setFiltro(f.k)}
              className={"shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition-all " +
                (activo ? "bg-forest text-white shadow-sm" : "bg-beige text-coffee/60 active:bg-beige-dark")}>
              {f.t} {c}
            </button>
          );
        })}
      </div>

      {/* Lista de productos (mejor que tabla en celular) */}
      <div className="divide-y divide-beige-dark">
        {filtrados.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-coffee/40">No se encontró nada</p>
        )}
        {filtrados.map((p) => {
          const e = estado(p);
          return (
            <div key={p.id} className="flex items-center gap-3 px-4 py-3 active:bg-beige/30">
              {/* Info */}
              <div className="min-w-0 flex-1">
                <p className="font-bold text-forest-dark text-sm truncate">{p.producto}</p>
                <p className="text-xs text-coffee/40">{p.label}</p>
                {p.produccionPendiente > 0 && (
                  <p className="text-xs font-semibold text-honey-dark mt-0.5">{p.produccionPendiente} por preparar</p>
                )}
              </div>

              {/* Stock number */}
              <div className="text-right shrink-0">
                <p className={"text-xl font-bold " + (p.stock === 0 ? "text-red-600" : "text-forest")}>{p.stock}</p>
                {p.reservado > 0 && <p className="text-[11px] text-honey-dark">{p.reservado} apart.</p>}
              </div>

              {/* Badge */}
              <span className={"shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold " + e.cls}>
                {e.t}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
