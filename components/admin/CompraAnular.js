"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { anularCompraAccion } from "../../app/admin/compras/actions";

export default function CompraAnular({ id }) {
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [pend, start] = useTransition();

  function anular() {
    start(async () => {
      const r = await anularCompraAccion({ id, motivo });
      if (r && r.error) toast.error(r.error);
      else {
        toast.success("Compra anulada");
        setAbierto(false);
      }
    });
  }

  if (!abierto) {
    return (
      <button onClick={() => setAbierto(true)} className="rounded-lg border border-red-300 px-3 py-1 text-xs text-red-700">
        Anular con motivo
      </button>
    );
  }
  return (
    <div className="space-y-2">
      <input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo (obligatorio)" className="w-full rounded-lg border border-beige-dark bg-white px-3 py-2 text-sm" />
      <div className="flex gap-2">
        <button onClick={anular} disabled={pend} className="rounded-lg bg-red-700 px-3 py-1 text-xs text-white disabled:opacity-50">
          {pend ? "Anulando..." : "Confirmar anulacion"}
        </button>
        <button onClick={() => setAbierto(false)} className="rounded-lg border border-beige-dark px-3 py-1 text-xs text-coffee">Cancelar</button>
      </div>
    </div>
  );
}
