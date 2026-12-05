import Link from "next/link";
import { pedidos } from "../../../data/admin-demo";
import { fmt } from "../../../lib/catalog";
import { totalPedido, Demo } from "../../../components/admin/pedido-ui";

export const metadata = { title: "Clientes | Admin" };

export default function AdminClientes() {
  const mapa = {};
  for (const p of pedidos) {
    if (!mapa[p.cliente]) mapa[p.cliente] = [];
    mapa[p.cliente].push(p);
  }
  const clientes = Object.keys(mapa)
    .map((nombre) => {
      const lista = [...mapa[nombre]].sort((a, b) => b.fecha.localeCompare(a.fecha));
      const comprado = lista
        .filter((p) => p.estado !== "cancelado")
        .reduce((s, p) => s + totalPedido(p), 0);
      return { nombre, lista, comprado, ultimo: lista[0].fecha };
    })
    .sort((a, b) => b.ultimo.localeCompare(a.ultimo));

  return (
    <div className="space-y-4">
      <p className="inline-block rounded bg-honey/20 px-3 py-1 text-xs font-semibold text-coffee">
        NO FUNCIONAL: clientes de ejemplo (DEMO), nada se guarda
      </p>
      <h1 className="font-serif text-2xl text-forest">Clientes<Demo /></h1>
      <p className="text-xs text-coffee">
        FALTA: telefono y direccion reales. Vendran del checkout cuando se guarden los pedidos en la base de datos.
      </p>

      <ul className="space-y-3">
        {clientes.map((c) => (
          <li key={c.nombre} className="rounded-xl bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-forest">{c.nombre}</p>
                <p className="text-xs text-coffee">
                  {c.lista.length} {c.lista.length === 1 ? "pedido" : "pedidos"} · ultimo: {c.ultimo}
                </p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-forest">{fmt(c.comprado)}</p>
                <p className="text-[10px] text-coffee">sin cancelados</p>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {c.lista.map((p) => (
                <Link
                  key={p.id}
                  href={"/admin/pedidos/" + p.id}
                  className="rounded-full bg-beige px-3 py-1 text-xs text-coffee"
                >
                  {p.id}
                </Link>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
