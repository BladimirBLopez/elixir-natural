import Link from "next/link";
import { Search, SearchX, ClipboardList, ChevronRight, Factory } from "lucide-react";
import { usuarioActual } from "../../../lib/guard";
import { listarPedidos, listarProduccion } from "../../../lib/services/pedidos-admin";
import { fmt } from "../../../lib/catalog";
import { EstadoBadge, PagoBadge, totalPedido } from "../../../components/admin/pedido-ui";
import { PageHeader, Card, EmptyState, Boton } from "../../../components/admin/ui";

import { pasoPedido, metodoDe } from "../../../lib/pedido-flujo.mjs";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pedidos | Admin" };

export default async function AdminPedidos({ searchParams }) {
  await usuarioActual();
  const [todos, produccion] = await Promise.all([listarPedidos(), listarProduccion()]);

  const totalPorPreparar = produccion.filter(
    (x) => x.situacion === "planificado"
  ).reduce((n, x) => n + x.cantidad, 0);

  const sp = (await searchParams) || {};
  const estado = sp.estado ? String(sp.estado) : "";
  const q = sp.q
    ? String(sp.q).trim().toLowerCase().slice(0, 60)
    : "";

  const filtros = [
    { k: "activos", t: "Pendientes" },
    { k: "cobrar", t: "Por cobrar" },
    { k: "preparar", t: "Por preparar" },
    { k: "entregar", t: "Por entregar" },
    { k: "en_camino", t: "En camino" },
    { k: "revisar", t: "Por revisar" },
    { k: "historial", t: "Historial" },
    { k: "todos", t: "Todos" },
  ];

  const filtro = filtros.some(
    (f) => f.k === sp.tarea
  )
    ? String(sp.tarea)
    : estado || q ? "todos" : "activos";

  function coincide(p, k) {
    if (k === "todos") return true;

    if (k === "activos") {
      return !["entregado", "cancelado"]
        .includes(p.estado);
    }

    if (k === "historial") {
      return ["entregado", "cancelado"]
        .includes(p.estado);
    }

    if (k === "entregar") {
      return ["recoger", "enviar"]
        .includes(p.tarea);
    }

    return p.tarea === k;
  }

  const porBusqueda = q
    ? todos.filter((p) =>
        p.id.toLowerCase().includes(q) ||
        p.cliente.toLowerCase().includes(q)
      )
    : todos;

  const lista = porBusqueda.filter(
    (p) => coincide(p, filtro) &&
      (!estado || p.estado === estado)
  );

  const cuenta = (k) =>
    porBusqueda.filter((p) => coincide(p, k)).length;

  const href = (k) => {
    const par = new URLSearchParams();
    par.set("tarea", k);
    if (q) par.set("q", q);
    return "/admin/pedidos?" + par.toString();
  };

  const limpiarHref =
    "/admin/pedidos?tarea=" + encodeURIComponent(filtro);

  const chipCls = (on) =>
    "inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border-2 px-4 text-sm font-bold transition-all active:scale-[0.97] " +
    (on ? "border-forest bg-forest text-white shadow-sm" : "border-beige-dark bg-white text-coffee hover:border-forest/40");
  const pillCls = (on) =>
    "rounded-full px-1.5 text-xs font-bold " + (on ? "bg-white/20 text-white" : "bg-beige text-coffee/70");

  const hayFiltro = Boolean(estado || q || filtro !== "todos");

  return (
    <div className="space-y-4">
      <PageHeader title="Pedidos" subtitle={cuenta("activos") + " pedidos activos"} />

      {totalPorPreparar > 0 && (
        <Link href="/admin/pedidos/preparar" className="flex items-center gap-3 rounded-2xl border-2 border-honey/40 bg-honey/10 p-4 transition-all hover:border-honey hover:shadow-md active:scale-[0.99]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-honey/20 text-honey-dark">
            <Factory size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-bold text-forest-dark">{totalPorPreparar} unidades por preparar</p>
            <p className="text-xs text-coffee/60">Toca para ver la hoja de producción</p>
          </div>
          <ChevronRight size={18} className="shrink-0 text-coffee/30" />
        </Link>
      )}

      {/* ── Búsqueda ── */}
      <form action="/admin/pedidos" method="get" className="flex gap-2">
        {estado && <input type="hidden" name="estado" value={estado} />}
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-coffee/40" />
          <input name="q" defaultValue={q} placeholder="Buscar pedido o cliente"
            className="min-h-[48px] w-full rounded-xl border-2 border-beige-dark bg-cream py-2.5 pl-10 pr-3 text-base font-medium focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 md:text-sm" />
        </div>
        <Boton type="submit">Buscar</Boton>
        {q && <Boton href={limpiarHref} variante="secundario">Limpiar</Boton>}
      </form>

      {/* ── Filtros ── */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
        {filtros.map((f) => (
          <Link
            key={f.k}
            href={href(f.k)}
            className={chipCls(filtro === f.k)}
          >
            {f.t}
            <span className={pillCls(filtro === f.k)}>
              {cuenta(f.k)}
            </span>
          </Link>
        ))}
      </div>

      {/* ── Lista ── */}
      {lista.length === 0 && todos.length === 0 && (
        <EmptyState icono={ClipboardList} title="Aún no hay pedidos" text="Cuando un cliente compre, el pedido aparece aquí." />
      )}
      {lista.length === 0 && todos.length > 0 && hayFiltro && (
        <EmptyState icono={SearchX} title="Sin resultados" text="No hay pedidos en esta categoria."
          accion={<Boton href={href("todos")} variante="secundario">Ver todos</Boton>} />
      )}

      <ul className="space-y-3">
        {lista.map((p) => (
          <li key={p.id}>
            <Link href={"/admin/pedidos/" + p.id} className="block">
              <Card className="transition-all hover:border-forest/30 hover:shadow-lg active:scale-[0.995]">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-coffee/50">{p.id} · {p.fecha}</p>
                    <p className="mt-0.5 truncate text-base font-bold text-forest-dark">{p.cliente}</p>
                    <p className="mt-0.5 truncate text-xs text-coffee/60">{p.entrega}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-forest">{fmt(totalPedido(p))}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div className="flex flex-wrap gap-2">
                    {["entregado", "cancelado"].includes(p.estado) ? (
                      <EstadoBadge estado={p.estado} />
                    ) : (
                      <span className="rounded-full bg-beige px-3 py-1 text-xs font-bold text-forest">
                        {pasoPedido({
                          ...p,
                          metodo: metodoDe(p.entrega)
                        }).titulo}
                      </span>
                    )}
                    <PagoBadge pago={p.pago} />
                  </div>
                  <ChevronRight size={16} className="shrink-0 text-coffee/30" />
                </div>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
