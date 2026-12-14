"use client";
import { useState } from "react";
import { Search } from "lucide-react";

function estadoProducto(p) {
  const esEncargo = ["make_to_order", "scheduled"].includes(p.modalidad);
  if (esEncargo) return { t: "Encargo", cls: "bg-violet-100 text-violet-800" };
  if (p.stock === 0) return { t: "Agotado", cls: "bg-red-100 text-red-800" };
  if (p.minStock > 0 && p.stock <= p.minStock) return { t: "Bajo", cls: "bg-amber-100 text-amber-800" };
  return { t: "En stock", cls: "bg-green-100 text-green-800" };
}

const FILTROS = [
  { k: "", t: "Todos" },
  { k: "stock", t: "En stock" },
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
    const e = estadoProducto(p);
    if (filtro === "stock") return e.t === "En stock";
    if (filtro === "bajo") return e.t === "Bajo";
    if (filtro === "agotado") return e.t === "Agotado";
    if (filtro === "encargo") return e.t === "Encargo";
    return true;
  });

  const cuenta = (k) => {
    if (!k) return productos.length;
    return productos.filter((p) => {
      const e = estadoProducto(p);
      if (k === "stock") return e.t === "En stock";
      if (k === "bajo") return e.t === "Bajo";
      if (k === "agotado") return e.t === "Agotado";
      if (k === "encargo") return e.t === "Encargo";
      return false;
    }).length;
  };

  const thCls = "px-3 py-2.5 text-left text-[11px] font-bold uppercase tracking-widest text-coffee/40";
  const thR = "px-3 py-2.5 text-right text-[11px] font-bold uppercase tracking-widest text-coffee/40";

  return (
    <div>
      {/* Búsqueda */}
      <div className="border-b border-beige-dark px-3 py-2">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-coffee/30" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar producto..."
            className="min-h-[40px] w-full rounded-lg border border-beige-dark bg-cream pl-9 pr-3 text-sm font-medium focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest/20"
          />
        </div>
      </div>

      {/* Filtros */}
      <div className="flex gap-1.5 overflow-x-auto border-b border-beige-dark px-3 py-2">
        {FILTROS.map((f) => {
          const c = cuenta(f.k);
          if (c === 0 && f.k) return null;
          const activo = filtro === f.k;
          return (
            <button key={f.k} onClick={() => setFiltro(f.k)}
              className={"shrink-0 rounded-full px-3 py-1 text-xs font-bold transition-all " +
                (activo ? "bg-forest text-white" : "bg-beige text-coffee/60 hover:bg-beige-dark")}>
              {f.t} {c}
            </button>
          );
        })}
      </div>

      {/* Tabla */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-beige-dark">
              <th className={thCls}>Producto</th>
              <th className={thR}>Stock</th>
              <th className={thR + " hidden sm:table-cell"}>Apartado</th>
              <th className={thCls + " text-center"}>Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-beige-dark">
            {filtrados.length === 0 && (
              <tr><td colSpan={4} className="px-3 py-8 text-center text-sm text-coffee/40">Sin resultados</td></tr>
            )}
            {filtrados.map((p) => {
              const e = estadoProducto(p);
              return (
                <tr key={p.id} className="transition-colors hover:bg-beige/20">
                  <td className="px-3 py-2.5">
                    <p className="font-semibold text-forest-dark">{p.producto}</p>
                    <p className="text-xs text-coffee/40">{p.label}</p>
                    {p.produccionPendiente > 0 && (
                      <p className="text-xs text-honey-dark">{p.produccionPendiente} por preparar</p>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <span className={"text-lg font-bold " + (p.stock === 0 ? "text-red-600" : "text-forest")}>{p.stock}</span>
                  </td>
                  <td className="hidden px-3 py-2.5 text-right text-coffee/60 sm:table-cell">
                    {p.reservado > 0 ? p.reservado : "—"}
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <span className={"inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold " + e.cls}>{e.t}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
