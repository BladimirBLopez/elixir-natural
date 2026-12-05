export const ESTADOS = [
  { k: "pendiente", t: "Pendiente", c: "bg-amber-100 text-amber-800" },
  { k: "confirmado", t: "Confirmado", c: "bg-blue-100 text-blue-800" },
  { k: "preparando", t: "Preparando", c: "bg-purple-100 text-purple-800" },
  { k: "enviado", t: "Enviado", c: "bg-indigo-100 text-indigo-800" },
  { k: "entregado", t: "Entregado", c: "bg-green-100 text-green-800" },
  { k: "cancelado", t: "Cancelado", c: "bg-red-100 text-red-800" },
];

export const PAGOS = {
  pendiente: { t: "Pago pendiente", c: "bg-amber-100 text-amber-800" },
  verificado: { t: "Pago verificado", c: "bg-green-100 text-green-800" },
  rechazado: { t: "Pago rechazado", c: "bg-red-100 text-red-800" },
  reembolsado: { t: "Reembolsado", c: "bg-beige text-coffee" },
};

export function totalPedido(p) {
  return p.items.reduce((s, i) => s + i.cantidad * i.precio, 0);
}

export function EstadoBadge({ estado }) {
  const e = ESTADOS.find((x) => x.k === estado) || { t: estado, c: "bg-beige text-coffee" };
  return <span className={"rounded px-2 py-0.5 text-xs " + e.c}>{e.t}</span>;
}

export function PagoBadge({ pago }) {
  const e = PAGOS[pago] || { t: pago, c: "bg-beige text-coffee" };
  return <span className={"rounded px-2 py-0.5 text-xs " + e.c}>{e.t}</span>;
}

export function Demo() {
  return (
    <span className="ml-2 rounded bg-honey/20 px-2 py-0.5 text-[10px] font-bold text-coffee">DEMO</span>
  );
}
