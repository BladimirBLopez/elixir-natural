import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { usuarioActual } from "../../../../lib/guard";
import { listarProduccion } from "../../../../lib/services/pedidos-admin";
import BotonImprimir from "../../../../components/admin/BotonImprimir";

export const dynamic = "force-dynamic";
export const metadata = { title: "Que preparar | Admin" };

export default async function QuePreparar() {
  await usuarioActual();
  const todo = await listarProduccion();
  const grupos = [
    ["Preparar", todo.filter((x) => x.situacion === "planificado")],
    ["Por revisar", todo.filter((x) => ["historico", "sin_planificar"].includes(x.situacion))],
    ["Sin confirmar (todavia no preparar)", todo.filter((x) => x.situacion === "pendiente")],
  ];
  const ahora = new Date().toLocaleString("es-BO", { timeZone: "America/La_Paz" });

  return (
    <div className="area-imprimir space-y-4">
      <div className="solo-imprimir border-b-2 border-forest pb-3">
        <p className="font-serif text-2xl font-bold">Elixir Natural</p>
        <p className="text-xs">elixirnatural.shop · Hoja de preparacion</p>
      </div>
      <Link href="/admin/pedidos" className="no-imprimir inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-coffee">
        <ArrowLeft size={18} />
        Pedidos
      </Link>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-forest">Que preparar</h1>
          <p className="text-xs text-coffee/70">Generado: {ahora}</p>
        </div>
        <BotonImprimir />
      </div>
      {todo.length === 0 && <p className="text-sm text-coffee/70">No hay nada pendiente de preparar.</p>}
      {grupos.map(([titulo, datos]) => datos.length > 0 && (
        <section key={titulo}>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-coffee/70">{titulo}</h2>
          <ul className="divide-y divide-beige-dark border-y border-beige-dark text-sm text-coffee">
            {datos.map((x, n) => (
              <li key={n} className="flex items-start gap-3 py-2.5">
                <span className="flex h-8 min-w-[2.5rem] shrink-0 items-center justify-center rounded-lg bg-beige px-1.5 text-sm font-bold text-forest">{x.cantidad}x</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-forest">{x.producto}</span>
                  <span className="block text-xs text-coffee/70">{x.presentacion} · {x.modalidad} · {x.pedidos} pedido(s)</span>
                  {x.piezasPorPaquete > 1 && (
                    <span className="block text-xs">{x.piezasPorPaquete} piezas por paquete · Total: {x.cantidad * x.piezasPorPaquete} piezas</span>
                  )}
                  {x.produccion && <span className="block text-xs">Elaboracion: {x.produccion}</span>}
                  {x.desde && <span className="block text-xs">Desde: {x.desde}</span>}
                  {x.hasta && <span className="block text-xs">Hasta: {x.hasta}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
