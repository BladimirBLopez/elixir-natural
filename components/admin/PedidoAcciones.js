"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { cambiarEstadoAccion, cancelarPedidoAccion } from "../../app/admin/pedidos/actions";

const SIG = { pendiente: "Marcar confirmado", confirmado: "Marcar preparando", preparando: "Marcar enviado", enviado: "Marcar entregado" };
const CANCELABLES = ["pendiente", "confirmado", "preparando"];

export default function PedidoAcciones({ code, estado, esAdmin }) {
  const [pend, start] = useTransition();
  const [error, setError] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const btn = "rounded-lg bg-forest px-3 py-2 text-sm text-cream disabled:opacity-50";

  function avanzar() {
    setError("");
    start(async () => {
      const r = await cambiarEstadoAccion({ code });
      if (r && r.error) { setError(r.error); toast.error(r.error); }
      else toast.success("Estado actualizado");
    });
  }
  function anular() {
    setError("");
    start(async () => {
      const r = await cancelarPedidoAccion({ code, motivo });
      if (r && r.error) { setError(r.error); toast.error(r.error); }
      else { setAbierto(false); toast.success("Pedido anulado, stock devuelto"); }
    });
  }

  return (
    <div className="w-full space-y-2">
      <div className="flex flex-wrap gap-2">
        {SIG[estado] && <button onClick={avanzar} disabled={pend} className={btn}>{SIG[estado]}</button>}
        {esAdmin && CANCELABLES.includes(estado) && (
          <button onClick={() => setAbierto(!abierto)} disabled={pend} className="rounded-lg bg-red-700 px-3 py-2 text-sm text-cream disabled:opacity-50">Anular con motivo</button>
        )}
      </div>
      {abierto && (
        <div className="space-y-2 rounded-xl bg-white p-3 shadow-sm">
          <input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo de la anulacion" className="w-full rounded-lg border border-beige-dark px-3 py-2 text-sm" />
          <button onClick={anular} disabled={pend} className="rounded-lg bg-red-700 px-3 py-2 text-sm text-cream disabled:opacity-50">Confirmar anulacion (devuelve el stock)</button>
        </div>
      )}
      {error && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
