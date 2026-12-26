import Link from "next/link";
import { Search, SearchX, ClipboardList, ChevronRight, Plus, Store, Truck } from "lucide-react";
import { usuarioActual } from "../../../lib/guard";
import { listarPedidos } from "../../../lib/services/pedidos-admin";
import { fmt } from "../../../lib/catalog";
import { MarcasPedido, totalPedido } from "../../../components/admin/pedido-ui";
import { PageHeader, EmptyState, Boton } from "../../../components/admin/ui";

import { ETAPAS, etapaDe, metodoDe, dia } from "../../../lib/pedido-flujo.mjs";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pedidos | Admin" };

export default async function AdminPedidos({ searchParams }) {
  await usuarioActual();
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
    "inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-bold transition-all active:scale-[0.97] " +
    (on ? "border-forest bg-forest text-white shadow-sm" : "border-beige-dark bg-white text-coffee hover:border-forest/40");
  const pillCls = (on) =>
    "rounded-full px-1.5 text-xs font-bold " + (on ? "bg-black/25 text-white" : "bg-beige text-coffee/70");

  const hayFiltro = Boolean(q || filtro !== "todos");

  return (
    <div className="space-y-4">
      <PageHeader title="Pedidos" subtitle={cuenta("activos") + " por hacer"}>
        <Boton href="/admin/pedidos/nuevo"><Plus size={18} /> Nuevo pedido</Boton>
      </PageHeader>

      {/* ── Búsqueda ── */}
      <form action="/admin/pedidos" method="get" className="flex gap-2">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-coffee/40" />
          <input name="q" defaultValue={q} placeholder="Buscar pedido o cliente"
            className="min-h-[48px] w-full rounded-xl border border-beige-dark bg-white py-2.5 pl-10 pr-3 text-base font-medium focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 md:text-sm" />
        </div>
        <Boton type="submit" variante="secundario">Buscar</Boton>
        {q && <Boton href={limpiarHref} variante="secundario">Limpiar</Boton>}
      </form>

      {/* ── Filtros ── */}
      <div className="-mx-4 flex gap-2 scrollbar-hide overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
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

      {lista.length > 0 && (
        <ul className="divide-y divide-beige-dark overflow-hidden rounded-2xl border border-beige-dark bg-white shadow-sm">
          {lista.map((p) => {
            const metodo = metodoDe(p.entrega);
            const Icono = metodo === "recojo" ? Store : Truck;
            const enCurso = ["preparar", "entregar"].includes(etapaDe(p.tarea));
            return (
              <li key={p.id}>
                <Link href={"/admin/pedidos/" + p.id} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-cream active:bg-beige/60">
                  <div className="grid min-w-0 flex-1 gap-x-4 gap-y-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-forest-dark">{p.cliente}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-sm text-coffee/70">
                        <Icono size={15} className="shrink-0" aria-label={metodo === "recojo" ? "Lo recoge" : "Entrega a domicilio"} />
                        <span className="truncate">{p.id} · {enCurso && p.fechaEntrega ? "Para el " + dia(p.fechaEntrega) : p.fecha}</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 md:justify-end"><MarcasPedido situacion={{ ...p, metodo }} total={totalPedido(p)} /></div>
                  </div>
                  <p className="shrink-0 text-right text-base font-bold text-forest md:w-24">{fmt(totalPedido(p))}</p>
                  <ChevronRight size={18} className="shrink-0 text-coffee/40" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
