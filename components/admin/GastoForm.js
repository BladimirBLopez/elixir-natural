"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { registrarGastoAccion } from "../../app/admin/finanzas/actions";
import { Boton } from "./ui";
import Modal from "./Modal";

const campo =
  "mt-1 min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base md:text-sm focus:outline-none focus:ring-2 focus:ring-forest/40";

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
        monto: Number(String(f.monto).replace(",", ".")),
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
    <>
      <Boton onClick={() => setAbierto(true)}>+ Nuevo gasto</Boton>
      <Modal
        abierto={abierto}
        onCerrar={() => setAbierto(false)}
        titulo="Nuevo gasto"
        pie={
          <Boton className="w-full" onClick={guardar} disabled={pend}>
            {pend ? "Guardando..." : "Guardar gasto"}
          </Boton>
        }
      >
        <div className="space-y-3">
          <label className="block text-sm font-medium text-forest">Tipo de gasto
            <input className={campo} value={f.categoria} onChange={set("categoria")} placeholder="Ej: Bolsas, Transporte" />
          </label>
          <label className="block text-sm font-medium text-forest">Monto (Bs)
            <input className={campo} value={f.monto} onChange={set("monto")} inputMode="decimal" />
          </label>
          <label className="block text-sm font-medium text-forest">Fecha (vacia = hoy)
            <input type="date" className={campo} value={f.fecha} onChange={set("fecha")} />
          </label>
          <label className="block text-sm font-medium text-forest">Detalle (opcional)
            <input className={campo} value={f.descripcion} onChange={set("descripcion")} />
          </label>
        </div>
      </Modal>
    </>
  );
}
