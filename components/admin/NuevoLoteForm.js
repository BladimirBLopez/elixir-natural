"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { crearLoteAccion } from "../../app/admin/inventario/actions";
import { Boton } from "./ui";
import { Plus } from "lucide-react";

const campo =
  "mt-1 min-h-[48px] w-full rounded-xl border-2 border-beige-dark bg-cream px-3 text-base font-medium focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 md:text-sm";
const etiqueta = "block text-sm font-semibold text-forest-dark";

export default function NuevoLoteForm({ variantes }) {
  const [abierto, setAbierto] = useState(false);
  const [pend, start] = useTransition();
  const [f, setF] = useState({ variantId: variantes[0] ? String(variantes[0].id) : "", codigo: "", cantidad: "", elaboracion: "", vence: "", notas: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  function guardar() {
    if (!f.cantidad || Number(f.cantidad) < 1) { toast.error("Escribe la cantidad"); return; }
    start(async () => {
      const r = await crearLoteAccion({
        variantId: Number(f.variantId), codigo: f.codigo, cantidad: Number(f.cantidad),
        elaboracion: f.elaboracion, vence: f.vence, notas: f.notas,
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
    <div>
      <Boton variante={abierto ? "secundario" : "principal"} onClick={() => setAbierto(!abierto)} className="w-full">
        <Plus size={18} /> {abierto ? "Cerrar" : "Agregar stock"}
      </Boton>
      {abierto && (
        <div className="mt-3 space-y-4 rounded-2xl border-2 border-beige-dark bg-white p-4 shadow-md">
          <label className={etiqueta}>Producto y presentación
            <select className={campo} value={f.variantId} onChange={set("variantId")}>
              {variantes.map((v) => (<option key={v.id} value={v.id}>{v.producto} ({v.label})</option>))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={etiqueta}>Cantidad *
              <input className={campo} value={f.cantidad} onChange={set("cantidad")} inputMode="numeric" placeholder="Ej: 20" />
            </label>
            <label className={etiqueta}>Código de tanda
              <input className={campo} value={f.codigo} onChange={set("codigo")} placeholder="Auto si vacío" />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className={etiqueta}>Elaboración
              <input type="date" className={campo} value={f.elaboracion} onChange={set("elaboracion")} />
            </label>
            <label className={etiqueta}>Vencimiento
              <input type="date" className={campo} value={f.vence} onChange={set("vence")} />
            </label>
          </div>
          <label className={etiqueta}>Notas
            <input className={campo} value={f.notas} onChange={set("notas")} placeholder="Opcional" />
          </label>
          <Boton className="w-full" onClick={guardar} disabled={pend}>
            {pend ? "Guardando..." : "Guardar tanda"}
          </Boton>
        </div>
      )}
    </div>
  );
}
