"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { anularGastoAccion } from "../../app/admin/finanzas/actions";
import { Boton } from "./ui";

export default function GastoAnular({ id }) {
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [pend, start] = useTransition();

  function anular() {
    start(async () => {
      const r = await anularGastoAccion({ id, motivo });
      if (r && r.error) toast.error(r.error);
      else {
        toast.success("Gasto anulado");
        setAbierto(false);
      }
    });
  }

  if (!abierto) {
    return (
      <Boton variante="peligroSuave" onClick={() => setAbierto(true)}>
        Anular con motivo
      </Boton>
    );
  }
  return (
    <div className="space-y-2">
      <input
        value={motivo}
        onChange={(e) => setMotivo(e.target.value)}
        placeholder="Motivo (obligatorio)"
        className="min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base md:text-sm focus:outline-none focus:ring-2 focus:ring-forest/40"
      />
      <div className="flex gap-2">
        <Boton variante="peligro" onClick={anular} disabled={pend}>
          {pend ? "Anulando..." : "Confirmar anulacion"}
        </Boton>
        <Boton variante="secundario" onClick={() => setAbierto(false)}>
          Cancelar
        </Boton>
      </div>
    </div>
  );
}
