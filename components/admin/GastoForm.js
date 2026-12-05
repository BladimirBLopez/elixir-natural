"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { registrarGastoAccion } from "../../app/admin/finanzas/actions";

const campo = "mt-1 w-full rounded-lg border border-beige-dark bg-white px-3 py-2 text-sm";

export default function GastoForm() {
  const [abierto, setAbierto] = useState(false);
  const [pend, start] = useTransition();
  const [f, setF] = useState({ categoria: "", descripcion: "", monto: "", fecha: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  function guardar() {
    start(async () => {
      const r = await registrarGastoAccion({
        categoria: f.categoria,
        descripcion: f.descripcion,
        monto: Number(f.monto),
        fecha: f.fecha,
      });
      if (r && r.error) toast.error(r.error);
      else {
        toast.success("Gasto registrado");
        setAbierto(false);
        setF({ categoria: "", descripcion: "", monto: "", fecha: "" });
      }
    });
  }

  return (
    <div className="space-y-3">
      <button onClick={() => setAbierto(!abierto)} className="rounded-lg bg-forest px-3 py-2 text-sm text-cream">
        {abierto ? "Cerrar" : "+ Nuevo gasto"}
      </button>
      {abierto && (
        <div className="space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
          <label className="block text-sm font-medium text-forest">Categoria
            <input className={campo} value={f.categoria} onChange={set("categoria")} placeholder="Ej: Bolsas, Transporte" />
          </label>
          <label className="block text-sm font-medium text-forest">Monto (Bs)
            <input className={campo} value={f.monto} onChange={set("monto")} inputMode="decimal" />
          </label>
          <label className="block text-sm font-medium text-forest">Fecha (si no, hoy)
            <input type="date" className={campo} value={f.fecha} onChange={set("fecha")} />
          </label>
          <label className="block text-sm font-medium text-forest">Detalle (opcional)
            <input className={campo} value={f.descripcion} onChange={set("descripcion")} />
          </label>
          <button onClick={guardar} disabled={pend} className="w-full rounded-lg bg-forest px-3 py-2 text-sm text-cream disabled:opacity-50">
            {pend ? "Guardando..." : "Guardar gasto"}
          </button>
        </div>
      )}
    </div>
  );
}
