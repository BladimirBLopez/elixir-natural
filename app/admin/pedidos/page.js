import Link from "next/link";
import { Search, SearchX, ClipboardList, ChevronRight } from "lucide-react";
import { usuarioActual } from "../../../lib/guard";
import { listarPedidos } from "../../../lib/services/pedidos-admin";
import { fmt } from "../../../lib/catalog";
import { MarcasPedido, totalPedido } from "../../../components/admin/pedido-ui";
import EliminarPedido from "../../../components/admin/EliminarPedido";
import { PageHeader, Card, EmptyState, Boton } from "../../../components/admin/ui";

import { ETAPAS, etapaDe, metodoDe, dia } from "../../../lib/pedido-flujo.mjs";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pedidos | Admin" };

export default async function AdminPedidos({ searchParams }) {
  const yo = await usuarioActual();
  const todos = await listarPedidos();

  const sp = (await searchParams) || {};
  const q = sp.q
    ? String(sp.q).trim().toLowerCase().slice(0, 60)
    : "";

  // Las mismas etapas en todo el panel. Al buscar se mira en todos los pedidos
  const filtros = [
    { k: "activos", t: "Por hacer" },
    ...ETAPAS,
    { k: "todos", t: "Todos" },
  ];
  const filtro = filtros.some((f) => f.k === sp.tarea) ? String(sp.tarea) : q ? "todos" : "activos";

  function coincide(p, k) {
    const etapa = etapaDe(p.tarea);
    if (k === "todos") return true;
    if (k === "activos") return ["pago", "preparar", "entregar"].includes(etapa);
    return etapa === k;
  }

  const porBusqueda = q
    ? todos.filter((p) =>
        p.id.toLowerCase().includes(q) ||
        p.cliente.toLowerCase().includes(q)
      )
    : todos;

  const lista = porBusqueda.filter((p) => coincide(p, filtro));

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
    "rounded-full px-1.5 text-xs font-bold " + (on ? "bg-black/25 text-white" : "bg-beige text-coffee/70");

  // Solo el administrador, y solo pedidos sin dinero ni comprobante por revisar
  const eliminable = (p) =>
    yo.role === "admin" &&
    !["verificado", "reembolsado"].includes(p.pago) &&
    p.comprobante !== "pendiente" &&
    (["pendiente", "cancelado"].includes(p.estado) || (p.estado === "confirmado" && p.pagoDespues));

  const hayFiltro = Boolean(q || filtro !== "todos");

  return (
    <div className="space-y-4">
      <PageHeader title="Pedidos" subtitle={cuenta("activos") + " por hacer"}>
        <Boton href="/admin/pedidos/nuevo">Nuevo pedido</Boton>
      </PageHeader>

      {/* ── Búsqueda ── */}
      <form action="/admin/pedidos" method="get" className="flex gap-2">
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
        {filtros.filter((f) => !["debe", "todos"].includes(f.k) || f.k === filtro || (f.k === "debe" && cuenta("debe") > 0)).map((f) => (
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

      {filtro === "preparar" && lista.length > 0 && (
        <Boton href="/admin/pedidos/preparar" variante="secundario">Ver todo junto por proveedor</Boton>
      )}

      {/* ── Lista ── */}
      {lista.length === 0 && todos.length === 0 && (
        <EmptyState icono={ClipboardList} title="Aún no hay pedidos" text="Cuando un cliente compre, el pedido aparece aquí." />
      )}
      {lista.length === 0 && todos.length > 0 && hayFiltro && (
        <EmptyState icono={SearchX} title="Sin resultados" text="No hay pedidos aquí."
          accion={<Boton href={href("todos")} variante="secundario">Ver todos</Boton>} />
      )}

      <ul className="space-y-3">
        {lista.map((p) => (
          <li key={p.id} className="relative">
            <Link href={"/admin/pedidos/" + p.id} className="block">
              <Card className="transition-all hover:border-forest/30 hover:shadow-lg active:scale-[0.995]">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-coffee/50">{p.id} · {p.fecha}</p>
                    <p className="mt-0.5 truncate text-base font-bold text-forest-dark">{p.cliente}</p>
                    {p.fechaEntrega && !["entregado", "cancelado", "pendiente"].includes(p.estado) && <p className="mt-0.5 text-xs font-semibold text-forest">Para el {dia(p.fechaEntrega)}</p>}
                    <p className="mt-0.5 truncate text-xs text-coffee/60">{p.entrega}</p>
                    {p.estado === "cancelado" && eliminable(p) && p.comprobante !== "pendiente" && (
                      <p className="mt-0.5 text-xs text-coffee/60">Se borra solo 24 horas después de anulado</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-forest">{fmt(totalPedido(p))}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div className="flex flex-wrap gap-2">
                    <MarcasPedido situacion={{ ...p, metodo: metodoDe(p.entrega) }} total={totalPedido(p)} />
                  </div>
                  {eliminable(p)
                    ? <span className="w-9 shrink-0" />
                    : <ChevronRight size={16} className="shrink-0 text-coffee/30" />}
                </div>
              </Card>
            </Link>
            {eliminable(p) && <EliminarPedido code={p.id} cliente={p.cliente} />}
          </li>
        ))}
      </ul>
    </div>
  );
}
