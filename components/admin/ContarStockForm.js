"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ajustarInventarioAccion } from "../../app/admin/inventario/actions";
import { Boton } from "./ui";
import { ClipboardCheck } from "lucide-react";

const campo =
  "mt-1 min-h-[48px] w-full rounded-xl border-2 border-beige-dark bg-cream px-3 text-base font-medium focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 md:text-sm";
const etiqueta = "block text-sm font-semibold text-forest-dark";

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
      if (!Number.isInteger(n) || n < 0) { toast.error("Usa números enteros positivos"); return; }
      if (n !== l.fisico) items.push({ loteId: l.id, contado: n });
    }
    if (items.length === 0) { toast.error("No cambiaste ningún número"); return; }
    if (motivo.trim().length < 3) { toast.error("Escribe el motivo (mínimo 3 letras)"); return; }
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
    <div>
      <Boton variante="secundario" onClick={() => setAbierto(!abierto)} className="w-full">
        <ClipboardCheck size={18} /> {abierto ? "Cerrar" : "Contar stock"}
      </Boton>
      {abierto && (
        <div className="mt-3 space-y-4 rounded-2xl border-2 border-beige-dark bg-white p-4 shadow-md">
          <p className="text-sm text-coffee/60">
            Cuenta lo que hay en el estante. Si no cambió, déjalo vacío.
          </p>
          {lotes.length === 0 && <p className="text-sm text-coffee/60">No hay tandas para contar.</p>}
          {lotes.map((l) => {
            const v = cuentas[l.id];
            const n = v === undefined || v === "" ? null : Number(v);
            const dif = n === null || !Number.isInteger(n) ? null : n - l.fisico;
            return (
              <div key={l.id} className="rounded-2xl border-2 border-beige-dark bg-cream/50 p-4">
                <p className="font-bold text-forest-dark">{l.producto} · {l.label}</p>
                <p className="text-xs text-coffee/50">Tanda {l.codigo}</p>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs font-medium text-coffee/50">Sistema dice</p>
                    <p className="text-xl font-bold text-forest">{l.fisico}</p>
                  </div>
                  <label className={etiqueta}>Contaste
                    <input className={campo} value={v === undefined ? "" : v} onChange={poner(l.id)} inputMode="numeric" placeholder="—" />
                  </label>
                </div>
                {dif !== null && dif !== 0 && (
                  <p className={"mt-2 text-sm font-bold " + (dif > 0 ? "text-green-700" : "text-red-700")}>
                    {dif > 0 ? "+" + dif + " de más" : dif + " faltan"}
                  </p>
                )}
              </div>
            );
          })}
          <label className={etiqueta}>Motivo del conteo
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
