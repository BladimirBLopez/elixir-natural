"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { registrarMermaAccion } from "../../app/admin/inventario/actions";
import { Boton } from "./ui";

const campo =
  "mt-1 min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base md:text-sm focus:outline-none focus:ring-2 focus:ring-forest/40";

export default function PerdidaForm({ lotes }) {
  const [abierto, setAbierto] = useState(false);
  const [pend, start] = useTransition();
  const [loteId, setLoteId] = useState("");
  const [cantidad, setCantidad] = useState("");
  const [motivo, setMotivo] = useState("");

  const lote = lotes.find((l) => String(l.id) === loteId);

  function guardar() {
    if (!lote) {
      toast.error("Elige la tanda");
      return;
    }
    const n = Number(cantidad);
    if (!Number.isInteger(n) || n < 1) {
      toast.error("Escribe cuántas se perdieron (1 o más)");
      return;
    }
    if (n > lote.max) {
      toast.error("En esa tanda solo quedan " + lote.max);
      return;
    }
    if (motivo.trim().length < 3) {
      toast.error("Escribe el motivo (mínimo 3 letras)");
      return;
    }
    start(async () => {
      const r = await registrarMermaAccion({ loteId: lote.id, cantidad: n, motivo });
      if (r && r.error) toast.error(r.error);
      else {
        toast.success("Pérdida registrada");
        setAbierto(false);
        setLoteId("");
        setCantidad("");
        setMotivo("");
      }
    });
  }

  return (
    <div className="space-y-3">
      <Boton variante="secundario" onClick={() => setAbierto(!abierto)}>
        {abierto ? "Cerrar" : "Se perdió o se dañó algo"}
      </Boton>
      {abierto && (
        <div className="space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
          {lotes.length === 0 ? (
            <p className="text-sm text-coffee">No hay tandas con stock.</p>
          ) : (
            <>
              <label className="block text-sm font-medium text-forest">Tanda
                <select className={campo} value={loteId} onChange={(e) => setLoteId(e.target.value)}>
                  <option value="">Elige la tanda</option>
                  {lotes.map((l) => (
                    <option key={l.id} value={l.id}>{l.producto} ({l.label}) · {l.codigo} · quedan {l.max}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium text-forest">Cuántas se perdieron
                <input className={campo} value={cantidad} onChange={(e) => setCantidad(e.target.value)} inputMode="numeric" />
              </label>
              <label className="block text-sm font-medium text-forest">Motivo
                <input className={campo} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ej: se rompió, se venció" />
              </label>
              <Boton className="w-full" onClick={guardar} disabled={pend}>
                {pend ? "Guardando..." : "Guardar pérdida"}
              </Boton>
            </>
          )}
        </div>
      )}
    </div>
  );
}
