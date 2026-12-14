"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Search, Plus, X } from "lucide-react";
import { crearLoteAccion } from "../../app/admin/inventario/actions";
import { Boton } from "./ui";

const campo =
  "mt-1 min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 md:text-sm";

const FILTROS = [
  { id: "todos", label: "Todos" },
  { id: "agotado", label: "Agotados" },
  { id: "bajo", label: "Bajos" },
  { id: "ok", label: "OK" },
];

function estado(p) {
  if (p.stock === 0) return "agotado";
  if (p.min_stock > 0 && p.stock <= p.min_stock) return "bajo";
  return "ok";
}

function Badge({ tipo }) {
  const estilos = {
    agotado: "bg-red-100 text-red-700",
    bajo: "bg-amber-100 text-amber-700",
    ok: "bg-emerald-100 text-emerald-700",
  };
  const textos = { agotado: "Sin stock", bajo: "Bajo", ok: "OK" };
  return (
    <span className={"rounded-full px-2 py-0.5 text-[10px] font-bold " + estilos[tipo]}>
      {textos[tipo]}
    </span>
  );
}

function colorPunto(tipo) {
  return { agotado: "bg-red-500", bajo: "bg-amber-500", ok: "bg-emerald-500" }[tipo];
}

export default function InventarioPanel({ productos }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [modal, setModal] = useState(false);
  const [pend, start] = useTransition();

  const soloStock = productos.filter(
    (p) => !["make_to_order", "scheduled"].includes(p.modalidad)
  );

  const [f, setF] = useState({
    variantId: soloStock[0] ? String(soloStock[0].id) : "",
    cantidad: "",
    elaboracion: "",
    vence: "",
    notas: "",
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const filtrados = soloStock.filter((p) => {
    const e = estado(p);
    if (filtro !== "todos" && e !== filtro) return false;
    if (!q) return true;
    return (p.producto + " " + p.label).toLowerCase().includes(q.toLowerCase());
  });

  const orden = { agotado: 0, bajo: 1, ok: 2 };
  const ordenados = [...filtrados].sort((a, b) => orden[estado(a)] - orden[estado(b)]);

  function guardar() {
    if (!f.cantidad || Number(f.cantidad) < 1) {
      toast.error("Escribe la cantidad");
      return;
    }
    start(async () => {
      const r = await crearLoteAccion({
        variantId: Number(f.variantId),
        codigo: "",
        cantidad: Number(f.cantidad),
        elaboracion: f.elaboracion,
        vence: f.vence,
        notas: f.notas,
      });
      if (r && r.error) toast.error(r.error);
      else {
        toast.success("Stock agregado");
        setModal(false);
        setF({ ...f, cantidad: "", elaboracion: "", vence: "", notas: "" });
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-3">
      {/* Búsqueda */}
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-coffee/30" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar producto..."
          className="min-h-[44px] w-full rounded-xl border border-beige-dark bg-white pl-9 pr-3 text-sm focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
        />
      </div>

      {/* Filtros */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {FILTROS.map((fi) => {
          const activo = filtro === fi.id;
          const cant = soloStock.filter((p) => fi.id === "todos" || estado(p) === fi.id).length;
          return (
            <button
              key={fi.id}
              onClick={() => setFiltro(fi.id)}
              className={"shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors " +
                (activo
                  ? "border-forest bg-forest text-white"
                  : "border-beige-dark bg-white text-coffee/60 hover:border-forest/30")}
            >
              {fi.label} ({cant})
            </button>
          );
        })}
      </div>

      {/* Botón agregar */}
      <Boton onClick={() => setModal(true)} className="w-full">
        <Plus size={18} /> Agregar stock
      </Boton>

      {/* Lista */}
      <div className="rounded-2xl border border-beige-dark bg-white overflow-hidden">
        {ordenados.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-coffee/40">No se encontró nada</p>
        )}
        {ordenados.map((p, i) => {
          const e = estado(p);
          return (
            <div
              key={p.id}
              className={"flex items-center gap-3 px-4 py-3 " + (i > 0 ? "border-t border-beige-dark/60" : "")}
            >
              <span className={"h-2.5 w-2.5 shrink-0 rounded-full " + colorPunto(e)} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-forest-dark truncate">{p.producto}</p>
                <p className="text-xs text-coffee/40">{p.label}</p>
              </div>
              <span className={"text-lg font-bold " + (e === "agotado" ? "text-red-600" : e === "bajo" ? "text-amber-600" : "text-forest")}>
                {p.stock}
              </span>
              <Badge tipo={e} />
            </div>
          );
        })}
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setModal(false)} />
          <div className="relative w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-5 shadow-2xl space-y-4 animate-in slide-in-from-bottom"
            style={{ maxHeight: "90vh", overflowY: "auto" }}>
            <div className="flex items-center justify-between">
              <p className="text-lg font-bold text-forest">Agregar stock</p>
              <button onClick={() => setModal(false)} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-beige text-coffee/50">
                <X size={20} />
              </button>
            </div>

            <label className="block text-sm font-medium text-coffee">
              Producto
              <select className={campo} value={f.variantId} onChange={set("variantId")}>
                {soloStock.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.producto} ({v.label})
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm font-medium text-coffee">
              Cantidad *
              <input className={campo} value={f.cantidad} onChange={set("cantidad")} inputMode="numeric" placeholder="Ej: 20" />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block text-sm font-medium text-coffee">
                Elaboración
                <input type="date" className={campo} value={f.elaboracion} onChange={set("elaboracion")} />
              </label>
              <label className="block text-sm font-medium text-coffee">
                Vencimiento
                <input type="date" className={campo} value={f.vence} onChange={set("vence")} />
              </label>
            </div>

            <label className="block text-sm font-medium text-coffee">
              Notas
              <input className={campo} value={f.notas} onChange={set("notas")} placeholder="Opcional" />
            </label>

            <Boton className="w-full" onClick={guardar} disabled={pend}>
              {pend ? "Guardando..." : "Guardar"}
            </Boton>
          </div>
        </div>
      )}
    </div>
  );
}
