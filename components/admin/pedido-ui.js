import { Etiqueta } from "./ui";

export const ESTADOS = [
  { k: "pendiente", t: "Por cobrar", c: "bg-amber-100 text-amber-900", d: "bg-amber-600" },
  { k: "confirmado", t: "Confirmado", c: "bg-blue-100 text-blue-900", d: "bg-blue-600" },
  { k: "preparando", t: "Por entregar", c: "bg-purple-100 text-purple-900", d: "bg-purple-600" },
  { k: "enviado", t: "Enviado", c: "bg-indigo-100 text-indigo-900", d: "bg-indigo-600" },
  { k: "entregado", t: "Entregado", c: "bg-green-100 text-green-900", d: "bg-green-600" },
  { k: "cancelado", t: "Anulado", c: "bg-red-100 text-red-900", d: "bg-red-600" },
];

export const PAGOS = {
  pendiente: { t: "Pago pendiente", c: "bg-amber-100 text-amber-900", d: "bg-amber-600" },
  verificado: { t: "Pago verificado", c: "bg-green-100 text-green-900", d: "bg-green-600" },
  rechazado: { t: "Pago rechazado", c: "bg-red-100 text-red-900", d: "bg-red-600" },
  reembolsado: { t: "Reembolsado", c: "bg-beige text-coffee", d: "bg-coffee/50" },
};

export function totalPedido(p) {
  if (p.total != null && Number.isFinite(Number(p.total))) {
    return Number(p.total);
  }
  return p.items.reduce(
    (s, i) => s + i.cantidad * i.precio, 0
  );
}

export function EstadoBadge({ estado }) {
  const e = ESTADOS.find((x) => x.k === estado) || { t: estado, c: "bg-beige text-coffee", d: "bg-coffee/50" };
  return <Etiqueta clase={e.c} punto={e.d}>{e.t}</Etiqueta>;
}

export function PagoBadge({ pago }) {
  const e = PAGOS[pago] || { t: pago, c: "bg-beige text-coffee", d: "bg-coffee/50" };
  return <Etiqueta clase={e.c} punto={e.d}>{e.t}</Etiqueta>;
}
