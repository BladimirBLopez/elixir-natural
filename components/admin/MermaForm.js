"use client";
import { useState, useTransition } from "react";
import { registrarMermaAccion } from "../../app/admin/inventario/actions";

export default function MermaForm({ loteId, max }) {
  const [abierto, setAbierto] = useState(false);
  const [cantidad, setCantidad] = useState("");
  const [motivo, setMotivo] = useState("");
  const [msg, setMsg] = useState("");
  const [pendiente, start] = useTransition();

  function enviar() {
    setMsg("");
    start(async () => {
      const r = await registrarMermaAccion({ loteId, cantidad: Number(cantidad), motivo });
      if (r && r.error) setMsg(r.error);
      else { setAbierto(false); setCantidad(""); setMotivo(""); }
    });
  }

  const campo = "min-h-[44px] w-full rounded-xl border border-beige-dark bg-white px-3 text-sm text-coffee";

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)}
        className="mt-3 inline-flex min-h-[44px] items-center rounded-xl border border-beige-dark bg-white px-4 text-sm font-medium text-coffee">
        Se perdió o se dañó algo
      </button>
    );
  }
  return (
    <div className="mt-3 space-y-2 border-t border-beige-dark pt-3">
      <input type="number" inputMode="numeric" min="1" max={max} value={cantidad}
        onChange={(e) => setCantidad(e.target.value)} placeholder={"Cantidad perdida (maximo " + max + ")"} className={campo} />
      <input type="text" value={motivo} maxLength={200}
        onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo (ej: se rompio, se vencio)" className={campo} />
      {msg && <p className="text-xs font-medium text-red-700">{msg}</p>}
      <div className="flex gap-2">
        <button type="button" disabled={pendiente} onClick={enviar}
          className="min-h-[44px] flex-1 rounded-xl bg-forest px-4 text-sm font-medium text-cream disabled:opacity-60">
          {pendiente ? "Guardando..." : "Guardar"}
        </button>
        <button type="button" onClick={() => setAbierto(false)}
          className="min-h-[44px] rounded-xl border border-beige-dark bg-white px-4 text-sm font-medium text-coffee">
          Cancelar
        </button>
      </div>
    </div>
  );
}
