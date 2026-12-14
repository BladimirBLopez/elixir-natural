"use client";
import { Banknote, ClipboardList, Landmark, QrCode } from "lucide-react";

const bs = (n) => "Bs " + Number(n).toFixed(2).replace(/\.00$/, "");
const METODOS = [
  { v: "efectivo", t: "Efectivo", Icon: Banknote },
  { v: "qr", t: "QR", Icon: QrCode },
  { v: "transferencia", t: "Transferencia", Icon: Landmark },
];

export default function VentasHoy({ ventas }) {
  const validas = ventas.filter((v) => v.estado !== "cancelado");
  const total = validas.reduce((s, v) => s + v.total, 0);
  const porMetodo = (m) => validas.filter((v) => v.metodo === m).reduce((s, v) => s + v.total, 0);

  return (
    <div className="space-y-4 pb-4">
      <div className="rounded-2xl border border-forest/20 bg-white p-4 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-coffee/60">Ventas de hoy</p>
        <p className="mt-1 text-4xl font-bold text-forest">{bs(total)}</p>
        <p className="text-sm text-coffee/70">{validas.length} {validas.length === 1 ? "venta" : "ventas"} en mostrador</p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {METODOS.map(({ v, t, Icon }) => (
          <div key={v} className="rounded-2xl border border-beige-dark bg-white p-3 text-center shadow-sm">
            <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-forest/10 text-forest"><Icon size={18} /></span>
            <p className="mt-1 text-xs text-coffee/70">{t}</p>
            <p className="text-base font-bold text-forest">{bs(porMetodo(v))}</p>
          </div>
        ))}
      </div>

      {ventas.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-beige-dark bg-cream/50 p-8 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-forest/10 text-forest"><ClipboardList size={24} /></span>
          <p className="font-semibold text-forest">Aún no hay ventas hoy</p>
          <p className="mt-1 text-sm text-coffee/60">Cuando cobres una venta aparecerá aquí.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {ventas.map((v) => {
            const anulada = v.estado === "cancelado";
            const m = METODOS.find((x) => x.v === v.metodo);
            return (
              <li key={v.id} className={"rounded-2xl border border-beige-dark bg-white p-3 shadow-sm " + (anulada ? "opacity-60" : "")}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-coffee/60">{v.hora} · {v.code}{m ? " · " + m.t : ""}</p>
                    <p className={"mt-0.5 line-clamp-2 text-sm text-coffee " + (anulada ? "line-through" : "")}>{v.detalle || "Sin detalle"}</p>
                    {anulada ? <span className="mt-1 inline-block rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-800">Anulada</span> : null}
                  </div>
                  <p className={"shrink-0 text-lg font-bold text-forest " + (anulada ? "line-through" : "")}>{bs(v.total)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
