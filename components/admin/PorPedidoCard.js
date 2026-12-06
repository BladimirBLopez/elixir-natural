"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { guardarPorPedidoAccion } from "../../app/admin/productos/pedido-actions";

export default function PorPedidoCard({ id, porPedido, horas }) {
  const router = useRouter();
  const [on, setOn] = useState(!!porPedido);
  const [h, setH] = useState(String(horas || 24));
  const [pend, start] = useTransition();
  const opciones = Array.from(new Set([24, 48, 72, Number(horas || 24)])).sort((a, b) => a - b);

  function guardar() {
    start(async () => {
      const r = await guardarPorPedidoAccion({ id, porPedido: on, leadHours: Number(h) });
      if (r && r.error) toast.error(r.error);
      else {
        toast.success("Guardado");
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-3 rounded-2xl border border-beige-dark bg-white p-4">
      <h2 className="font-serif text-lg text-forest">Venta por pedido</h2>
      <label className="flex min-h-[44px] items-center gap-3 text-sm text-coffee">
        <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} className="h-5 w-5" />
        Se prepara por pedido (Encargar)
      </label>
      <label className="block text-sm text-coffee">
        Horas de preparacion
        <select value={h} onChange={(e) => setH(e.target.value)} className="mt-1 min-h-[44px] w-full rounded-xl border border-beige-dark px-3">
          {opciones.map((o) => (
            <option key={o} value={String(o)}>{o} horas</option>
          ))}
        </select>
      </label>
      <p className="text-xs text-coffee/70">Con stock disponible se vende normal. Si falta stock, se pide fecha de entrega.</p>
      <button type="button" onClick={guardar} disabled={pend} className="min-h-[44px] w-full rounded-xl bg-forest px-3 py-3 text-sm font-medium text-white disabled:opacity-60">
        {pend ? "Guardando..." : "Guardar venta por pedido"}
      </button>
    </div>
  );
}
