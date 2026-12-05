"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { crearLoteAccion } from "../../app/admin/inventario/actions";

const campo = "mt-1 w-full rounded-lg border border-beige-dark bg-white px-3 py-2 text-sm";

export default function NuevoLoteForm({ variantes }) {
  const [abierto, setAbierto] = useState(false);
  const [pend, start] = useTransition();
  const [f, setF] = useState({ variantId: variantes[0] ? String(variantes[0].id) : "", codigo: "", cantidad: "", elaboracion: "", vence: "", notas: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  function guardar() {
    start(async () => {
      const r = await crearLoteAccion({
        variantId: Number(f.variantId),
        codigo: f.codigo,
        cantidad: Number(f.cantidad),
        elaboracion: f.elaboracion,
        vence: f.vence,
        notas: f.notas,
      });
      if (r && r.error) toast.error(r.error);
      else {
        toast.success("Lote creado");
        setAbierto(false);
        setF({ ...f, codigo: "", cantidad: "", elaboracion: "", vence: "", notas: "" });
      }
    });
  }

  return (
    <div className="space-y-3">
      <button onClick={() => setAbierto(!abierto)} className="rounded-lg bg-forest px-3 py-2 text-sm text-cream">
        {abierto ? "Cerrar" : "+ Nuevo lote"}
      </button>
      {abierto && (
        <div className="space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
          <label className="block text-sm font-medium text-forest">Presentacion
            <select className={campo} value={f.variantId} onChange={set("variantId")}>
              {variantes.map((v) => (<option key={v.id} value={v.id}>{v.producto} ({v.label})</option>))}
            </select>
          </label>
          <label className="block text-sm font-medium text-forest">Codigo de lote
            <input className={campo} value={f.codigo} onChange={set("codigo")} placeholder="Ej: KEF-0112" />
          </label>
          <label className="block text-sm font-medium text-forest">Cantidad
            <input className={campo} value={f.cantidad} onChange={set("cantidad")} inputMode="numeric" />
          </label>
          <label className="block text-sm font-medium text-forest">Elaboracion (opcional)
            <input type="date" className={campo} value={f.elaboracion} onChange={set("elaboracion")} />
          </label>
          <label className="block text-sm font-medium text-forest">Vencimiento (opcional)
            <input type="date" className={campo} value={f.vence} onChange={set("vence")} />
          </label>
          <label className="block text-sm font-medium text-forest">Notas (opcional)
            <input className={campo} value={f.notas} onChange={set("notas")} />
          </label>
          <button onClick={guardar} disabled={pend} className="w-full rounded-lg bg-forest px-3 py-2 text-sm text-cream disabled:opacity-50">
            {pend ? "Guardando..." : "Guardar lote"}
          </button>
        </div>
      )}
    </div>
  );
}
