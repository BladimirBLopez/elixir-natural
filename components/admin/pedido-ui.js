import { Etiqueta } from "./ui";
import { pasoPedido, tareaPedido, marcaDinero } from "../../lib/pedido-flujo.mjs";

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
