"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { registrarMermaAccion } from "../../app/admin/inventario/actions";
import { Boton } from "./ui";
import { Trash2 } from "lucide-react";

const campo =
  "mt-1 min-h-[48px] w-full rounded-xl border-2 border-beige-dark bg-cream px-3 text-base font-medium focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 md:text-sm";
const etiqueta = "block text-sm font-semibold text-forest-dark";

export default function PerdidaForm({ lotes }) {
  const [abierto, setAbierto] = useState(false);
  const [pend, start] = useTransition();
  const [loteId, setLoteId] = useState("");
  const [cantidad, setCantidad] = useState("");
  const [motivo, setMotivo] = useState("");

  const lote = lotes.find((l) => String(l.id) === loteId);

  function guardar() {
    if (!lote) { toast.error("Elige la tanda"); return; }
    const n = Number(cantidad);
    if (!Number.isInteger(n) || n < 1) { toast.error("Escribe cuántas se perdieron"); return; }
    if (n > lote.max) { toast.error("En esa tanda solo quedan " + lote.max); return; }
    if (motivo.trim().length < 3) { toast.error("Escribe el motivo (mínimo 3 letras)"); return; }
    start(async () => {
      const r = await registrarMermaAccion({ loteId: lote.id, cantidad: n, motivo });
      if (r && r.error) toast.error(r.error);
      else {
        toast.success("Pérdida registrada");
        setAbierto(false);
        setLoteId(""); setCantidad(""); setMotivo("");
      }
    });
  }

  return (
    <div>
      <Boton variante="secundario" onClick={() => setAbierto(!abierto)} className="w-full">
        <Trash2 size={18} /> {abierto ? "Cerrar" : "Registrar pérdida"}
      </Boton>
      {abierto && (
        <div className="mt-3 space-y-4 rounded-2xl border-2 border-beige-dark bg-white p-4 shadow-md">
          {lotes.length === 0 ? (
            <p className="text-sm text-coffee/60">No hay tandas con stock.</p>
          ) : (
            <>
              <label className={etiqueta}>Tanda afectada
                <select className={campo} value={loteId} onChange={(e) => setLoteId(e.target.value)}>
                  <option value="">Elige la tanda</option>
                  {lotes.map((l) => (
                    <option key={l.id} value={l.id}>{l.producto} ({l.label}) · {l.codigo} · quedan {l.max}</option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className={etiqueta}>Cantidad perdida
                  <input className={campo} value={cantidad} onChange={(e) => setCantidad(e.target.value)} inputMode="numeric" placeholder="Ej: 3" />
                </label>
                <label className={etiqueta}>Motivo
                  <input className={campo} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Se rompió, venció..." />
                </label>
              </div>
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
