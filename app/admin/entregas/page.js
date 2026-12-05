import Link from "next/link";
import { pedidos } from "../../../data/admin-demo.js";
import { PagoBadge, Demo, totalPedido } from "../../../components/admin/pedido-ui.js";

function estadoEntrega(estado) {
  if (estado === "entregado") return { t: "Entregada", c: "bg-green-100 text-green-800" };
  if (estado === "cancelado") return { t: "Cancelada", c: "bg-red-100 text-red-800" };
  if (estado === "preparando") return { t: "En preparacion", c: "bg-purple-100 text-purple-800" };
  return { t: "Por programar", c: "bg-amber-100 text-amber-800" };
}

function tieneKefir(p) {
  return p.items.some((i) => i.producto.toLowerCase().includes("kefir"));
}

export default function EntregasPage() {
  const lista = pedidos.map((p) => ({ p: p, e: estadoEntrega(p.estado) }));
  const cuenta = (t) => lista.filter((x) => x.e.t === t).length;
  const resumen = [
    { t: "Por programar", n: cuenta("Por programar") },
    { t: "En preparacion", n: cuenta("En preparacion") },
    { t: "Entregadas", n: cuenta("Entregada") },
    { t: "Canceladas", n: cuenta("Cancelada") },
  ];

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl text-forest">Entregas<Demo /></h1>

      <div className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-coffee">
        <p className="font-bold">NO FUNCIONAL: esta pantalla no guarda nada.</p>
        <p>FALTA: politica de entrega (zonas, horarios y costo). Direccion y horario aun no existen.</p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {resumen.map((r) => (
          <div key={r.t} className="rounded bg-cream p-3">
            <p className="text-xs text-coffee">{r.t}</p>
            <p className="text-xl font-bold text-forest">{r.n}</p>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        {lista.map(({ p, e }) => (
          <div key={p.id} className="rounded border border-beige bg-white p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link href={"/admin/pedidos/" + p.id} className="font-bold text-forest underline">{p.id}</Link>
              <span className={"rounded px-2 py-0.5 text-xs " + e.c}>{e.t}</span>
            </div>
            <p className="mt-1 text-coffee">{p.cliente} - pedido del {p.fecha}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <PagoBadge pago={p.pago} />
              <span className="text-coffee">Total: Bs {totalPedido(p)}</span>
            </div>
            <p className="mt-2 text-coffee">Direccion: FALTA</p>
            <p className="text-coffee">Fecha y hora de entrega: FALTA</p>
            {tieneKefir(p) ? (
              <p className="mt-1 text-xs text-coffee">Lleva kefir: cadena de frio. Entrega local el mismo dia (SUPUESTO, FALTA confirmar).</p>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
