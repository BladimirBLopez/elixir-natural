import { Etiqueta } from "./ui";
import { Check } from "lucide-react";
import { pasoPedido, tareaPedido, etapaDe, marcaDinero } from "../../lib/pedido-flujo.mjs";

export function totalPedido(p) {
  if (p.total != null && Number.isFinite(Number(p.total))) {
    return Number(p.total);
  }
  return p.items.reduce(
    (s, i) => s + i.cantidad * i.precio, 0
  );
}

const TONOS = {
  ambar: { c: "bg-amber-100 text-amber-900", d: "bg-amber-600" },
  verde: { c: "bg-green-100 text-green-900", d: "bg-green-600" },
  rojo: { c: "bg-red-100 text-red-900", d: "bg-red-600" },
};

// Lo unico que se muestra de un pedido: que toca hacer y si debe dinero
export function MarcasPedido({ situacion, total }) {
  const paso = pasoPedido(situacion);
  const dinero = marcaDinero({ pago: situacion.pago, tarea: tareaPedido(situacion), total });
  const tono = TONOS[paso.tono] || TONOS.ambar;
  return (
    <>
      <Etiqueta clase={tono.c} punto={tono.d}>{paso.titulo}</Etiqueta>
      {dinero && <Etiqueta clase={dinero.debe ? "bg-red-100 text-red-900" : "bg-beige text-coffee"} punto={dinero.debe ? "bg-red-600" : "bg-coffee/50"}>{dinero.t}</Etiqueta>}
    </>
  );
}

// Pago, Preparar y Entregar. Quien paga despues tiene el pago al final
export function ProgresoPedido({ situacion: s }) {
  const actual = { debe: "pago" }[etapaDe(tareaPedido(s))] || etapaDe(tareaPedido(s));
  const fin = s.estado === "entregado";
  const pasos = [
    { k: "preparar", t: "Preparar", listo: fin || s.estado === "enviado" || (s.estado !== "pendiente" && !s.porElaborar) },
    { k: "entregar", t: "Entregar", listo: fin },
  ];
  const pago = { k: "pago", t: "Pago", listo: s.pago === "verificado" || (fin && actual === "historial") };
  if (s.pagoDespues) pasos.push(pago); else pasos.unshift(pago);
  return (
    <ol aria-label="Avance del pedido" className="grid grid-cols-3 gap-2">
      {pasos.map((p) => {
        const aqui = p.k === actual;
        return (
          <li key={p.k} aria-current={aqui ? "step" : undefined} className={"border-t-4 pt-2 text-sm " + (p.listo ? "border-forest text-forest" : aqui ? "border-amber-500 font-bold text-amber-900" : "border-beige-dark text-coffee/70")}>
            <span className="inline-flex items-center gap-1.5">{p.listo && <Check size={16} aria-label="Listo" />}{p.t}</span>
          </li>
        );
      })}
    </ol>
  );
}
