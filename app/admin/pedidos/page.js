import Link from "next/link";
import { Search } from "lucide-react";
import { usuarioActual } from "../../../lib/guard";
import { listarPedidos } from "../../../lib/services/pedidos-admin";
import { fmt } from "../../../lib/catalog";
import { ESTADOS, EstadoBadge, PagoBadge, totalPedido } from "../../../components/admin/pedido-ui";
import { PageHeader, Card, EmptyState } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pedidos | Admin" };

export default async function AdminPedidos({ searchParams }) {
  await usuarioActual();
  const todos = await listarPedidos();
  const sp = (await searchParams) || {};
  const estado = sp.estado ? String(sp.estado) : "";
  const q = sp.q ? String(sp.q).trim().toLowerCase().slice(0, 60) : "";

  const porBusqueda = q
    ? todos.filter((p) => p.id.toLowerCase().includes(q) || p.cliente.toLowerCase().includes(q))
    : todos;
  const lista = estado ? porBusqueda.filter((p) => p.estado === estado) : porBusqueda;
  const cuenta = (k) => porBusqueda.filter((p) => p.estado === k).length;

  const href = (e) => {
    const par = new URLSearchParams();
    if (e) par.set("estado", e);
    if (q) par.set("q", q);
    const s = par.toString();
    return "/admin/pedidos" + (s ? "?" + s : "");
  };
  const chip = (on) =>
    "rounded-full px-3 py-1.5 text-xs font-medium " + (on ? "bg-forest text-cream" : "bg-white text-coffee shadow-sm");

  return (
    <div className="space-y-4">
      <PageHeader title="Pedidos" subtitle={todos.length + " en total"} />

      <form action="/admin/pedidos" method="get" className="flex gap-2">
        {estado && <input type="hidden" name="estado" value={estado} />}
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-coffee/50" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Buscar por codigo o cliente"
            className="w-full rounded-xl border border-beige-dark bg-white py-2.5 pl-9 pr-3 text-sm"
          />
        </div>
        <button type="submit" className="rounded-xl bg-forest px-4 text-sm font-medium text-cream">Buscar</button>
      </form>

      <div className="flex flex-wrap gap-2">
        <Link href={href("")} className={chip(!estado)}>Todos ({porBusqueda.length})</Link>
        {ESTADOS.filter((e) => !["confirmado", "enviado"].includes(e.k) || cuenta(e.k) > 0 || estado === e.k).map((e) => (
          <Link key={e.k} href={href(e.k)} className={chip(estado === e.k)}>
            {e.t} ({cuenta(e.k)})
          </Link>
        ))}
      </div>

      {lista.length === 0 && (
        <EmptyState title="Sin resultados" text="No hay pedidos con esa busqueda o estado." />
      )}

      <ul className="space-y-3">
        {lista.map((p) => (
          <li key={p.id}>
            <Link href={"/admin/pedidos/" + p.id} className="block">
              <Card className="transition hover:border-honey">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-forest">{p.id}</p>
                    <p className="text-xs text-coffee/70">{p.cliente} · {p.fecha}</p>
                    <p className="text-xs text-coffee/70">{p.entrega}</p>
                  </div>
                  <p className="font-semibold text-forest">{fmt(totalPedido(p))}</p>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <EstadoBadge estado={p.estado} />
                  <PagoBadge pago={p.pago} />
                </div>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
