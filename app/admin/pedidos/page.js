import Link from "next/link";
import { pedidos } from "../../../data/admin-demo";
import { fmt } from "../../../lib/catalog";
import { ESTADOS, EstadoBadge, PagoBadge, totalPedido, Demo } from "../../../components/admin/pedido-ui";

export const metadata = { title: "Pedidos | Admin" };

export default async function AdminPedidos({ searchParams }) {
  const sp = await searchParams;
  const estado = sp && sp.estado ? String(sp.estado) : "";
  const lista = estado ? pedidos.filter((p) => p.estado === estado) : pedidos;

  const chip = (on) =>
    "rounded-full px-3 py-1 text-xs " + (on ? "bg-forest text-cream" : "bg-white text-coffee shadow-sm");

  return (
    <div className="space-y-4">
      <p className="inline-block rounded bg-honey/20 px-3 py-1 text-xs font-semibold text-coffee">
        NO FUNCIONAL: pedidos de ejemplo (DEMO), nada se guarda
      </p>
      <h1 className="font-serif text-2xl text-forest">Pedidos<Demo /></h1>

      <div className="flex flex-wrap gap-2">
        <Link href="/admin/pedidos" className={chip(!estado)}>Todos</Link>
        {ESTADOS.map((e) => (
          <Link key={e.k} href={"/admin/pedidos?estado=" + e.k} className={chip(estado === e.k)}>
            {e.t}
          </Link>
        ))}
      </div>

      {lista.length === 0 && <p className="text-sm text-coffee">No hay pedidos con ese estado.</p>}

      <ul className="space-y-3">
        {lista.map((p) => (
          <li key={p.id}>
            <Link href={"/admin/pedidos/" + p.id} className="block rounded-xl bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-forest">{p.id}</p>
                  <p className="text-xs text-coffee">{p.cliente} · {p.fecha}</p>
                </div>
                <p className="font-semibold text-forest">{fmt(totalPedido(p))}</p>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <EstadoBadge estado={p.estado} />
                <PagoBadge pago={p.pago} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
