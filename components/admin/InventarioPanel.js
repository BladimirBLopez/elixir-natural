"use client";
import { useState, useTransition } from "react";
import { crearLoteAccion } from "../../app/admin/inventario/actions";
import { Search, X, Plus, ChevronDown } from "lucide-react";

function claseBadge(stock, min) {
  if (stock <= 0) return "bg-red-100 text-red-700";
  if (stock <= (min || 0)) return "bg-amber-100 text-amber-700";
  return "bg-emerald-100 text-emerald-700";
}

export default function InventarioPanel({ variantes = [] }) {
  const [buscar, setBuscar] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [modal, setModal] = useState(false);
  const [selProd, setSelProd] = useState("");
  const [cantidad, setCantidad] = useState("");
  const [notas, setNotas] = useState("");
  const [msg, setMsg] = useState(null);
  const [pending, startT] = useTransition();

  const soloStock = variantes.filter(
    (v) => v.modalidad === "stock" || v.modalidad === "hybrid"
  );

  const filtrados = soloStock.filter((v) => {
    const texto = `${v.producto} ${v.label}`.toLowerCase();
    if (buscar && !texto.includes(buscar.toLowerCase())) return false;
    if (filtro === "agotados") return v.stock <= 0;
    if (filtro === "bajos") return v.stock > 0 && v.stock <= (v.min_stock || 0);
    if (filtro === "ok") return v.stock > (v.min_stock || 0);
    return true;
  });

  const ordenados = [...filtrados].sort((a, b) => {
    if (a.stock <= 0 && b.stock > 0) return -1;
    if (a.stock > 0 && b.stock <= 0) return 1;
    if (a.stock <= (a.min_stock || 0) && b.stock > (b.min_stock || 0)) return -1;
    if (a.stock > (a.min_stock || 0) && b.stock <= (b.min_stock || 0)) return 1;
    return (a.producto || "").localeCompare(b.producto || "");
  });

  const filtros = [
    { key: "todos", label: "Todos", count: soloStock.length },
    { key: "agotados", label: "Agotados", count: soloStock.filter((v) => v.stock <= 0).length },
    { key: "bajos", label: "Bajos", count: soloStock.filter((v) => v.stock > 0 && v.stock <= (v.min_stock || 0)).length },
    { key: "ok", label: "OK", count: soloStock.filter((v) => v.stock > (v.min_stock || 0)).length },
  ];

  function abrirModal() {
    setSelProd("");
    setCantidad("");
    setNotas("");
    setMsg(null);
    setModal(true);
  }

  function guardar() {
    const vid = Number(selProd);
    const cant = Number(cantidad);
    if (!vid || !cant || cant < 1) {
      setMsg({ error: "Elige producto y cantidad." });
      return;
    }
    startT(async () => {
      const r = await crearLoteAccion({
        variantId: vid,
        codigo: "",
        cantidad: cant,
        notas: notas || "",
      });
      if (r?.error) {
        setMsg(r);
      } else {
        setMsg({ ok: "Stock agregado" });
        setTimeout(() => setModal(false), 800);
      }
    });
  }

  return (
    <div>
      {/* Barra de búsqueda y botón */}
      <div className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar producto..."
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-400"
          />
        </div>
        <button
          onClick={abrirModal}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-teal-600 text-white rounded-xl text-sm font-medium hover:bg-teal-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Agregar stock</span>
        </button>
      </div>

      {/* Filtros */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
        {filtros.map((f) => (
          <button
            key={f.key}
            onClick={() => setFiltro(f.key)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              filtro === f.key
                ? "bg-teal-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {f.label} ({f.count})
          </button>
        ))}
      </div>

      {/* Lista */}
      <div className="space-y-2">
        {ordenados.length === 0 && (
          <p className="text-center text-gray-400 py-8 text-sm">Sin resultados</p>
        )}
        {ordenados.map((v) => (
          <div
            key={v.id}
            className="flex items-center justify-between p-3 bg-white rounded-xl border border-gray-100"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-800 truncate">{v.producto}</p>
              {v.label && v.label !== v.producto && (
                <p className="text-xs text-gray-500 truncate">{v.label}</p>
              )}
            </div>
            <div className="flex items-center gap-2 ml-3">
              <span
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${claseBadge(
                  v.stock,
                  v.min_stock
                )}`}
              >
                {v.stock}
              </span>
              {v.min_stock > 0 && (
                <span className="text-xs text-gray-400">min {v.min_stock}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !pending && setModal(false)}
          />
          <div className="relative bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-gray-800">Agregar stock</h3>
              <button
                onClick={() => !pending && setModal(false)}
                className="p-1 rounded-lg hover:bg-gray-100"
              >
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Producto */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Producto</label>
                <div className="relative">
                  <select
                    value={selProd}
                    onChange={(e) => setSelProd(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                  >
                    <option value="">Seleccionar...</option>
                    {soloStock.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.producto} {v.label !== v.producto ? `- ${v.label}` : ""}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* Cantidad */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cantidad</label>
                <input
                  type="number"
                  min="1"
                  inputMode="numeric"
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  placeholder="Ej: 10"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                />
              </div>

              {/* Notas */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notas <span className="text-gray-400 font-normal">(opcional)</span>
                </label>
                <input
                  type="text"
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                  placeholder="Ej: Lote de proveedor Juan"
                  maxLength={200}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                />
              </div>

              {/* Mensaje */}
              {msg?.error && (
                <p className="text-sm text-red-600 bg-red-50 rounded-xl px-3 py-2">{msg.error}</p>
              )}
              {msg?.ok && (
                <p className="text-sm text-emerald-600 bg-emerald-50 rounded-xl px-3 py-2">{msg.ok}</p>
              )}

              {/* Botón guardar */}
              <button
                onClick={guardar}
                disabled={pending}
                className="w-full py-3 bg-teal-600 text-white rounded-xl text-sm font-semibold hover:bg-teal-700 transition-colors disabled:opacity-50"
              >
                {pending ? "Guardando..." : "Agregar stock"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
