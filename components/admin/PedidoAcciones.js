"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { cambiarEstadoAccion, cancelarPedidoAccion } from "../../app/admin/pedidos/actions";
import { claseBoton } from "./ui";

const SIG = { preparando: "Marcar entregado", enviado: "Marcar entregado" };
const CANCELABLES = ["pendiente", "confirmado", "preparando"];

export default function PedidoAcciones({ code, estado, pago, esAdmin }) {
  const [pend, start] = useTransition();
  const [error, setError] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const campo = "min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 md:text-sm";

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
        {SIG[estado] && (
          <button onClick={avanzar} disabled={pend} className={claseBoton("principal", "w-full sm:w-auto")}>
            {SIG[estado]}
          </button>
        )}
        {esAdmin && pago === "verificado" && CANCELABLES.includes(estado) && (<p className="w-full text-xs text-coffee/60">Para anular, primero reembolsa el pago.</p>)}
        {esAdmin && pago !== "verificado" && CANCELABLES.includes(estado) && (
          <button onClick={() => setAbierto(!abierto)} disabled={pend} className={claseBoton("peligroSuave", "w-full sm:w-auto")}>
            Anular con motivo
          </button>
        )}
      </div>
      {abierto && (
        <div className="space-y-2 rounded-xl border border-beige-dark bg-white p-3 shadow-sm">
          <input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo de la anulacion" className={campo} />
          <button onClick={anular} disabled={pend} className={claseBoton("peligro", "w-full")}>
            Confirmar anulacion (devuelve el stock)
          </button>
        </div>
      )}
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    </div>
  );
}
