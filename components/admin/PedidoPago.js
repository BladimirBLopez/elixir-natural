"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { registrarPagoAccion, reembolsarPagoAccion } from "../../app/admin/pedidos/pago-actions";

export default function PedidoPago({ code, pago, estado, esAdmin }) {
  const [pend, start] = useTransition();
  const [abierto, setAbierto] = useState(false);
  const [metodo, setMetodo] = useState("transferencia");
  const [ref, setRef] = useState("");
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");

  if (!esAdmin || estado === "cancelado") return null;
  const verificado = pago === "verificado";
  const campo = "w-full rounded-lg border border-beige-dark bg-white px-3 py-2 text-sm";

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
      <button onClick={() => setAbierto(!abierto)} disabled={pend} className="rounded-lg bg-forest px-3 py-2 text-sm text-cream disabled:opacity-50">
        {verificado ? "Reembolsar pago" : "Registrar pago"}
      </button>
      {abierto && !verificado && (
        <div className="space-y-2 rounded-xl bg-white p-3 shadow-sm">
          <p className="text-xs text-coffee/70">Confirma solo si ya recibiste el dinero. Se registra el total del pedido.</p>
          <select value={metodo} onChange={(e) => setMetodo(e.target.value)} className={campo}>
            <option value="transferencia">Transferencia</option>
            <option value="efectivo">Efectivo</option>
          </select>
          <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Referencia (opcional)" className={campo} />
          <button onClick={registrar} disabled={pend} className="rounded-lg bg-forest px-3 py-2 text-sm text-cream disabled:opacity-50">
            {pend ? "Guardando..." : "Confirmar pago recibido"}
          </button>
        </div>
      )}
      {abierto && verificado && (
        <div className="space-y-2 rounded-xl bg-white p-3 shadow-sm">
          <input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo del reembolso" className={campo} />
          <button onClick={reembolsar} disabled={pend} className="rounded-lg bg-red-700 px-3 py-2 text-sm text-cream disabled:opacity-50">
            {pend ? "Guardando..." : "Confirmar reembolso"}
          </button>
        </div>
      )}
      {error && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
