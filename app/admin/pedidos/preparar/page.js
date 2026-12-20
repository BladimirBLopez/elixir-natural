import Link from "next/link";
import { ArrowLeft, CalendarDays, Package } from "lucide-react";
import { usuarioActual } from "../../../../lib/guard";
import { listarProduccion } from "../../../../lib/services/pedidos-admin";
import BotonImprimir from "../../../../components/admin/BotonImprimir";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Producción | Admin"
};

function TarjetaProduccion({ x }) {
  const pack = x.piezasPorPaquete;
  const piezas = pack > 0
    ? x.cantidad * pack
    : null;

  return (
    <article className="space-y-3 rounded-2xl border border-beige-dark bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold text-forest">
            {x.producto}
          </p>
          <p className="text-xs text-coffee/70">
            {x.presentacion}
          </p>
          <p className="mt-1 text-xs text-coffee/60">
            {x.modalidad}
          </p>
        </div>

        <div className="shrink-0 rounded-xl bg-beige px-4 py-2 text-center">
          <p className="text-2xl font-bold text-forest">
            {x.cantidad}
          </p>
          <p className="text-xs text-coffee/70">
            Pendientes
          </p>
        </div>
      </div>

      {piezas !== null && (
        <div className="rounded-xl bg-beige/50 p-3">
          <p className="text-xs text-coffee/70">
            {pack} piezas por presentación
          </p>
          <p className="text-xl font-bold text-forest">
            {piezas} piezas pendientes
          </p>
        </div>
      )}

      <div className="space-y-1 text-xs text-coffee">
        {x.produccion && (
          <p>Elaboración: {x.produccion}</p>
        )}
        {x.desde && <p>Desde: {x.desde}</p>}
        {x.hasta && <p>Hasta: {x.hasta}</p>}
      </div>

      {x.retrasado && (
        <p className="rounded-lg bg-red-50 p-2 text-xs font-semibold text-red-700">
          Producción retrasada
        </p>
      )}

      <p className="text-xs font-medium text-coffee/70">
        {x.pedidos} pedido(s) asociado(s)
      </p>

      <div className="no-imprimir flex flex-wrap gap-2">
        {(x.codigos || []).map((code) => (
          <Link
            key={code}
            href={"/admin/pedidos/" + code}
            className="inline-flex min-h-[44px] items-center rounded-xl border border-beige-dark px-3 text-xs font-bold text-forest"
          >
            {code}
          </Link>
        ))}
      </div>
    </article>
  );
}

export default async function QuePreparar() {
  await usuarioActual();

  const todo = await listarProduccion();

  const autorizados = todo.filter(
    x => x.situacion === "planificado"
  );

  const revisar = todo.filter(
    x => ["historico", "sin_planificar"]
      .includes(x.situacion)
  );

  const pendientes = todo.filter(
    x => x.situacion === "pendiente"
  );

  const cantidad = autorizados.reduce(
    (n, x) => n + x.cantidad, 0
  );

  const piezas = autorizados.reduce(
    (n, x) => n + (
      x.piezasPorPaquete > 0
        ? x.cantidad * x.piezasPorPaquete
        : 0
    ), 0
  );

  const sinPiezas = autorizados.some(
    x => !(x.piezasPorPaquete > 0)
  );

  const retrasados = autorizados.filter(
    x => x.retrasado
  );

  const porFecha = new Map();

  for (const x of autorizados) {
    const fecha = x.produccion
      ? "Elaboración: " + x.produccion
      : "Producción a pedido";

    if (!porFecha.has(fecha)) {
      porFecha.set(fecha, []);
    }

    porFecha.get(fecha).push(x);
  }

  const ahora = new Date().toLocaleString(
    "es-BO",
    { timeZone: "America/La_Paz" }
  );

  return (
    <div className="area-imprimir space-y-4">

      <div className="solo-imprimir border-b-2 border-forest pb-3">
        <p className="font-serif text-2xl font-bold">
          Elixir Natural
        </p>
        <p className="text-xs">
          elixirnatural.shop · Hoja de producción
        </p>
      </div>

      <Link
        href="/admin/pedidos"
        className="no-imprimir inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-coffee"
      >
        <ArrowLeft size={18} />
        Pedidos
      </Link>

      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-forest">
            Qué preparar
          </h1>
          <p className="text-xs text-coffee/70">
            Generado: {ahora}
          </p>
        </div>
        <BotonImprimir />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-beige-dark bg-white p-4">
          <Package size={20} className="text-forest" />
          <p className="mt-2 text-xs text-coffee/70">
            Presentaciones pendientes
          </p>
          <p className="text-3xl font-bold text-forest">
            {cantidad}
          </p>
        </div>

        <div className="rounded-2xl border border-beige-dark bg-white p-4">
          <Package size={20} className="text-forest" />
          <p className="mt-2 text-xs text-coffee/70">
            Piezas calculadas
          </p>
          <p className="text-3xl font-bold text-forest">
            {piezas}
          </p>
          {sinPiezas && (
            <p className="text-xs text-honey-dark">
              Hay presentaciones sin equivalencia registrada.
            </p>
          )}
        </div>
      </div>

      {retrasados.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
          Hay {retrasados.length} grupo(s) de producción retrasados.
        </div>
      )}

      <section className="space-y-3">
        <h2 className="font-bold text-forest">
          Producción autorizada
        </h2>

        <p className="text-xs text-coffee/70">
          Solo pedidos con pago completo y planificación registrada.
        </p>

        {autorizados.length === 0 && (
          <p className="rounded-xl bg-beige p-4 text-sm text-coffee">
            No hay producción autorizada pendiente.
          </p>
        )}

        {Array.from(porFecha.entries()).map(
          ([fecha, datos]) => (
            <section key={fecha} className="space-y-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-forest">
                <CalendarDays size={17} />
                {fecha}
              </h3>

              {datos.map((x, n) => (
                <TarjetaProduccion key={n} x={x} />
              ))}
            </section>
          )
        )}
      </section>

      {revisar.length > 0 && (
        <details className="no-imprimir rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <summary className="cursor-pointer font-semibold text-amber-900">
            Por revisar ({revisar.length} grupos)
          </summary>
          <p className="mt-2 text-xs text-amber-900">
            Pedidos antiguos o sin planificación. Revisar antes de elaborar.
          </p>
          <div className="mt-3 space-y-3">
            {revisar.map((x, n) => (
              <TarjetaProduccion key={n} x={x} />
            ))}
          </div>
        </details>
      )}

      {pendientes.length > 0 && (
        <details className="no-imprimir rounded-2xl border border-beige-dark bg-beige/40 p-4">
          <summary className="cursor-pointer font-semibold text-coffee">
            Sin confirmar o sin pago ({pendientes.length} grupos)
          </summary>
          <p className="mt-2 text-xs text-coffee/70">
            No preparar hasta confirmar el pago completo y la planificación.
          </p>
          <div className="mt-3 space-y-3">
            {pendientes.map((x, n) => (
              <TarjetaProduccion key={n} x={x} />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
