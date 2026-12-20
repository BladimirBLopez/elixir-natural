"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { registrarPagoAccion, reembolsarPagoAccion } from "../../app/admin/pedidos/pago-actions";
import { claseBoton } from "./ui";

export default function PedidoPago({ code, pago, estado, esAdmin, total }) {
  const [pend, start] = useTransition();
  const [abierto, setAbierto] = useState(false);
  const [metodo, setMetodo] = useState("transferencia");
  const [ref, setRef] = useState("");
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");

  if (!esAdmin || estado === "cancelado") return null;
  const verificado = pago === "verificado";
  const campo = "min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 md:text-sm";

  function registrar() {
    setError("");
    start(async () => {
      const r = await registrarPagoAccion({ code, metodo, ref });
      if (r && r.error) { setError(r.error); toast.error(r.error); }
      else { setAbierto(false); setRef(""); toast.success("Pago registrado"); }
    });
  }
  function reembolsar() {
    setError("");
    start(async () => {
      const r = await reembolsarPagoAccion({ code, motivo });
      if (r && r.error) { setError(r.error); toast.error(r.error); }
      else { setAbierto(false); setMotivo(""); toast.success("Pago reembolsado"); }
    });
  }

  return (
    <div className="w-full space-y-2">
      {verificado && (
        <button
          type="button"
          onClick={() => setAbierto(!abierto)}
          disabled={pend}
          className={claseBoton("peligroSuave", "w-full sm:w-auto")}
        >
          Reembolsar pago
        </button>
      )}

      {!verificado && (
        <div className="space-y-2 rounded-xl border border-beige-dark bg-white p-3 shadow-sm">
          <div className="rounded-xl bg-beige p-4 text-center">
            <p className="text-xs font-semibold uppercase text-coffee/60">
              Importe total a cobrar
            </p>
            <p className="mt-1 text-3xl font-bold text-forest">
              Bs {Number(total).toLocaleString("es-BO", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
              })}
            </p>
          </div>

          <p className="text-sm text-coffee/70">
            Confirma únicamente cuando hayas recibido
            el importe completo.
          </p>
          <select value={metodo} onChange={(e) => setMetodo(e.target.value)} className={campo}>
            <option value="transferencia">Transferencia</option>
            <option value="efectivo">Efectivo</option>
          </select>
          <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Referencia (opcional)" className={campo} />
          <button onClick={registrar} disabled={pend} className={claseBoton("principal", "w-full")}>
            {pend ? "Guardando..." : "Confirmar pago recibido"}
          </button>
        </div>
      )}
      {abierto && verificado && (
        <div className="space-y-2 rounded-xl border border-beige-dark bg-white p-3 shadow-sm">
          <input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo del reembolso" maxLength={200} className={campo} />
          <button onClick={reembolsar} disabled={pend || motivo.trim().length < 3} className={claseBoton("peligro", "w-full")}>
            {pend ? "Guardando..." : "Confirmar reembolso"}
          </button>
        </div>
      )}
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    </div>
  );
}
