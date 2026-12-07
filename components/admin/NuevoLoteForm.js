"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { crearLoteAccion } from "../../app/admin/inventario/actions";
import { Boton } from "./ui";

const campo =
  "mt-1 min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base md:text-sm focus:outline-none focus:ring-2 focus:ring-forest/40";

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
        toast.success("Stock agregado");
        setAbierto(false);
        setF({ ...f, codigo: "", cantidad: "", elaboracion: "", vence: "", notas: "" });
      }
    });
  }

  return (
    <div className="space-y-3">
      <Boton variante={abierto ? "secundario" : "principal"} onClick={() => setAbierto(!abierto)}>
        {abierto ? "Cerrar" : "+ Agregar stock"}
      </Boton>
      {abierto && (
        <div className="space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
          <label className="block text-sm font-medium text-forest">Producto y presentación
            <select className={campo} value={f.variantId} onChange={set("variantId")}>
              {variantes.map((v) => (<option key={v.id} value={v.id}>{v.producto} ({v.label})</option>))}
            </select>
          </label>
          <label className="block text-sm font-medium text-forest">Nombre de la tanda (si lo dejas vacío, se pone solo)
            <input className={campo} value={f.codigo} onChange={set("codigo")} placeholder="Vacío = se pone solo" />
          </label>
          <label className="block text-sm font-medium text-forest">Cantidad
            <input className={campo} value={f.cantidad} onChange={set("cantidad")} inputMode="numeric" />
          </label>
          <label className="block text-sm font-medium text-forest">Fecha en que se preparó (opcional)
            <input type="date" className={campo} value={f.elaboracion} onChange={set("elaboracion")} />
          </label>
          <label className="block text-sm font-medium text-forest">Fecha de vencimiento (opcional)
            <input type="date" className={campo} value={f.vence} onChange={set("vence")} />
          </label>
          <label className="block text-sm font-medium text-forest">Notas (opcional)
            <input className={campo} value={f.notas} onChange={set("notas")} />
          </label>
          <Boton className="w-full" onClick={guardar} disabled={pend}>
            {pend ? "Guardando..." : "Guardar"}
          </Boton>
        </div>
      )}
    </div>
  );
}
