import Link from "next/link";
import { Search, SearchX, ClipboardList, ChevronRight } from "lucide-react";
import { usuarioActual } from "../../../lib/guard";
import { listarPedidos, listarProduccion } from "../../../lib/services/pedidos-admin";
import { fmt } from "../../../lib/catalog";
import { ESTADOS, EstadoBadge, PagoBadge, totalPedido } from "../../../components/admin/pedido-ui";
import { PageHeader, Card, EmptyState, Boton } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pedidos | Admin" };

export default async function AdminPedidos({ searchParams }) {
  await usuarioActual();
  const [todos, produccion] = await Promise.all([
    listarPedidos(),
    listarProduccion()
  ]);

  const planificados = produccion.filter(
    (x) => x.situacion === "planificado"
  );

  const pendientes = produccion.filter(
    (x) => x.situacion === "pendiente"
  );

  const revisar = produccion.filter(
    (x) => ["historico", "sin_planificar"].includes(x.situacion)
  );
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
  const limpiarHref = estado ? "/admin/pedidos?estado=" + encodeURIComponent(estado) : "/admin/pedidos";

  const chip = (on) =>
    "inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors " +
    (on ? "border-forest bg-forest text-cream" : "border-beige-dark bg-white text-coffee hover:bg-beige");
  const cuentaPill = (on) =>
    "rounded-full px-1.5 text-xs font-semibold " + (on ? "bg-white/20 text-cream" : "bg-beige text-coffee");

  const hayFiltro = Boolean(estado || q);

  return (
    <div className="space-y-4">
      <PageHeader title="Pedidos" subtitle={todos.length + " en total"} />

      <Card>
        <details open>
          <summary className="cursor-pointer font-semibold text-forest">
            Planificacion de produccion
          </summary>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              ["Planificados", planificados],
              ["Sin confirmar", pendientes],
              ["Por revisar", revisar]
            ].map(([titulo, datos]) => (
              <div key={titulo} className="rounded-xl bg-beige p-3">
                <p className="text-xs text-coffee/70">
                  {titulo}
                </p>
                <p className="text-xl font-bold text-forest">
                  {datos.reduce((n, x) => n + x.cantidad, 0)}
                </p>
              </div>
            ))}
          </div>

          <p className="mt-2 text-xs text-coffee/60">
            Cantidades expresadas en presentaciones de venta.
          </p>

          <Link href="/admin/pedidos/preparar" className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-forest px-4 text-sm font-medium text-cream">
            Ver e imprimir hoja Que preparar
          </Link>

          {produccion.length === 0 ? (
            <p className="mt-4 text-sm text-coffee/70">
              No hay encargos pendientes de planificacion.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {[
                ["Produccion planificada", planificados],
                ["Pendientes de confirmar", pendientes],
                ["Requieren revision", revisar]
              ].map(([titulo, datos]) => (
                datos.length > 0 && (
                  <div key={titulo}>
                    <h3 className="mb-2 text-sm font-semibold text-forest">
                      {titulo}
                    </h3>
                    <ul className="divide-y divide-beige-dark">
                      {datos.map((x, n) => (
                        <li key={n} className="flex items-start gap-3 py-3">
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-forest">
                              {x.producto}
                            </p>
                            <p className="text-xs text-coffee/70">
                              {x.presentacion} · {x.modalidad}
                              {x.piezasPorPaquete > 1 && (
                                <span className="block font-medium text-forest">
                                  {x.piezasPorPaquete} piezas por paquete
                                </span>
                              )}
                            </p>
                            {x.produccion && (
                              <p className="text-xs text-coffee">
                                Elaboracion: {x.produccion}
                              </p>
                            )}
                            {x.desde && (
                              <p className="text-xs text-coffee">
                                Preparacion estimada desde: {x.desde}
                              </p>
                            )}
                            {x.hasta && (
                              <p className="text-xs text-coffee">
                                Hasta: {x.hasta}
                              </p>
                            )}
                            {x.situacion === "historico" && (
                              <p className="text-xs text-honey-dark">
                                Condiciones originales por revisar.
                              </p>
                            )}
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-bold text-forest">
                              {x.cantidad}
                            </p>
                            {x.piezasPorPaquete > 1 && (
                              <p className="text-xs font-semibold text-forest">
                                {x.cantidad * x.piezasPorPaquete} piezas
                              </p>
                            )}
                            <p className="text-xs text-coffee/60">
                              {x.pedidos} pedido(s)
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              ))}
            </div>
          )}
        </details>
      </Card>

      <form action="/admin/pedidos" method="get" className="flex gap-2">
        {estado && <input type="hidden" name="estado" value={estado} />}
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-coffee/50" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Buscar por codigo o cliente"
            className="min-h-[44px] w-full rounded-xl border border-beige-dark bg-white py-2.5 pl-10 pr-3 text-base focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 md:text-sm"
          />
        </div>
        <Boton type="submit">Buscar</Boton>
        {q && <Boton href={limpiarHref} variante="secundario">Limpiar</Boton>}
      </form>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
        <Link href={href("")} className={chip(!estado)}>
          Todos <span className={cuentaPill(!estado)}>{porBusqueda.length}</span>
        </Link>
        {ESTADOS.filter((e) => !["confirmado", "enviado"].includes(e.k) || cuenta(e.k) > 0 || estado === e.k).map((e) => (
          <Link key={e.k} href={href(e.k)} className={chip(estado === e.k)}>
            {e.t} <span className={cuentaPill(estado === e.k)}>{cuenta(e.k)}</span>
          </Link>
        ))}
      </div>

      {lista.length === 0 && todos.length === 0 && (
        <EmptyState icono={ClipboardList} title="Aun no hay pedidos" text="Cuando un cliente compre en la tienda, el pedido aparece aqui." />
      )}
      {lista.length === 0 && todos.length > 0 && hayFiltro && (
        <EmptyState
          icono={SearchX}
          title="Sin resultados"
          text="No hay pedidos con esa busqueda o estado."
          accion={<Boton href="/admin/pedidos" variante="secundario">Ver todos</Boton>}
        />
      )}

      <ul className="space-y-3">
        {lista.map((p) => (
          <li key={p.id}>
            <Link href={"/admin/pedidos/" + p.id} className="block">
              <Card className="transition hover:border-honey">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-coffee/60">{p.id} · {p.fecha}</p>
                    <p className="mt-0.5 truncate font-semibold text-forest">{p.cliente}</p>
                    <p className="mt-0.5 truncate text-xs text-coffee/70">{p.entrega}</p>
                  </div>
                  <p className="shrink-0 text-lg font-bold text-forest">{fmt(totalPedido(p))}</p>
                  <ChevronRight size={18} className="mt-1 shrink-0 text-coffee/40" />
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
