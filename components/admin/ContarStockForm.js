"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ajustarInventarioAccion } from "../../app/admin/inventario/actions";
import { Boton } from "./ui";

const campo =
  "mt-1 min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-base md:text-sm focus:outline-none focus:ring-2 focus:ring-forest/40";

export default function ContarStockForm({ lotes }) {
  const [abierto, setAbierto] = useState(false);
  const [pend, start] = useTransition();
  const [cuentas, setCuentas] = useState({});
  const [motivo, setMotivo] = useState("");

  const poner = (id) => (e) => setCuentas({ ...cuentas, [id]: e.target.value });

  function guardar() {
    const items = [];
    for (const l of lotes) {
      const v = cuentas[l.id];
      if (v === undefined || v === "") continue;
      const n = Number(v);
      if (!Number.isInteger(n) || n < 0) {
        toast.error("Usa números enteros, 0 o más");
        return;
      }
      if (n !== l.fisico) items.push({ loteId: l.id, contado: n });
    }
    if (items.length === 0) {
      toast.error("No cambiaste ningún número");
      return;
    }
    if (motivo.trim().length < 3) {
      toast.error("Escribe el motivo (mínimo 3 letras)");
      return;
    }
    start(async () => {
      const r = await ajustarInventarioAccion({ motivo, items });
      if (r && r.error) toast.error(r.error);
      else {
        toast.success("Conteo guardado");
        setAbierto(false);
        setCuentas({});
        setMotivo("");
      }
    });
  }

  return (
    <div className="space-y-3">
      <Boton variante="secundario" onClick={() => setAbierto(!abierto)}>
        {abierto ? "Cerrar" : "Contar stock"}
      </Boton>
      {abierto && (
        <div className="space-y-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
          <p className="text-xs text-coffee/70">
            Cuenta lo que hay en el estante y escríbelo. Si no cambió, déjalo vacío.
          </p>
          {lotes.length === 0 && <p className="text-sm text-coffee">No hay tandas para contar.</p>}
          {lotes.map((l) => {
            const v = cuentas[l.id];
            const n = v === undefined || v === "" ? null : Number(v);
            const dif = n === null || !Number.isInteger(n) ? null : n - l.fisico;
            return (
              <div key={l.id} className="space-y-1 rounded-xl border border-beige-dark bg-cream p-3">
                <p className="text-sm font-semibold text-forest">{l.producto} · {l.label}</p>
                <p className="text-xs text-coffee/70">Tanda {l.codigo} · El sistema dice: {l.fisico}</p>
                <label className="block text-sm font-medium text-forest">Lo que contaste
                  <input className={campo} value={v === undefined ? "" : v} onChange={poner(l.id)} inputMode="numeric" />
                </label>
                {dif !== null && dif !== 0 && (
                  <p className="text-xs font-medium text-coffee">
                    {dif > 0 ? "Sobran " + dif : "Faltan " + Math.abs(dif)}
                  </p>
                )}
              </div>
            );
          })}
          <label className="block text-sm font-medium text-forest">Motivo del conteo
            <input className={campo} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ej: conteo del sábado" />
          </label>
          <Boton className="w-full" onClick={guardar} disabled={pend}>
            {pend ? "Guardando..." : "Guardar conteo"}
          </Boton>
        </div>
      )}
    </div>
  );
}
