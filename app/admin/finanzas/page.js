import Link from "next/link";
import { exigirAdmin } from "../../../lib/guard";
import { cargarFinanzas } from "../../../lib/services/finanzas";
import { fmt } from "../../../lib/catalog";
import GastoForm from "../../../components/admin/GastoForm";
import GastoAnular from "../../../components/admin/GastoAnular";
import MarcasPanel from "../../../components/admin/MarcasPanel";
import { cargarComisiones, cargarPanelMarcas } from "../../../lib/services/comisiones";
import { PageHeader, Card, StatCard, Section, EmptyState, Etiqueta, claseBoton } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Finanzas | Admin" };

export default async function AdminFinanzas({ searchParams }) {
  await exigirAdmin();
  const sp = await searchParams;
  const d = await cargarFinanzas(sp && sp.mes);
  const m = await cargarComisiones(d.mes);
  const panel = await cargarPanelMarcas();
  const gananciaTotal = d.ganancia + m.ajuste;
  const sinCostoU = d.sinCosto - m.sinCostoU;
  const sinCostoBs = d.ventaSinCosto - m.sinCostoBs;

  return (
    <div className="space-y-6">
      <PageHeader title="Finanzas" subtitle={"Mes " + d.mes + ". Ganancia = cobrado (solo lo que tiene costo cargado) menos lo que te costo y los gastos."} />
      <div className="flex gap-2">
        <Link href={"/admin/finanzas?mes=" + d.ant} className={claseBoton("secundario")}>Mes anterior</Link>
        {d.mes < d.actual && (
          <Link href={"/admin/finanzas?mes=" + d.sig} className={claseBoton("secundario")}>Mes siguiente</Link>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Cobrado" value={fmt(d.ingresos)} hint="Solo pagos verificados" />
        <StatCard label="Lo que te costo lo vendido" value={fmt(d.costo)} />
        <StatCard label="Gastos" value={fmt(d.totalGastos)} />
        <StatCard label="Ganancia" value={fmt(gananciaTotal)} tone={gananciaTotal < 0 ? "alerta" : "forest"} />
        <div className="col-span-2">
          <StatCard label="Compras del mes" value={fmt(d.compras)} hint="Plata que saliste a comprar insumos. No se resta de la ganancia: ya esta en lo que te costo lo vendido." />
        </div>
      </div>

      {sinCostoU > 0 && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Ojo: {sinCostoU} unidades (Bs {sinCostoBs.toFixed(2)}) se vendieron sin costo cargado. No entran en la ganancia porque no se sabe cuanto ganaste con ellas.
        </p>
      )}
      {d.sinPagoN > 0 && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Hay {d.sinPagoN} pedidos (Bs {d.sinPagoTotal.toFixed(2)}) sin pago verificado. No suman a lo cobrado hasta registrar el pago.
        </p>
      )}

      {(
        <Card>
          <p className="font-semibold text-forest">Comisiones del mes</p>
          {m.filas.length === 0 && <p className="text-sm text-coffee/70">Sin ventas de marcas este mes todavia.</p>}
          {m.filas.map((x) => (
            <p key={x.marca + x.pct} className="text-sm text-coffee/70">
              {x.marca}: vendiste {fmt(x.venta)} y te quedas el {x.pct}% = {fmt(x.comision)}
            </p>
          ))}
          <p className="mt-2 text-xs text-coffee/60">Cobrado incluye lo de las marcas, pero la ganancia ya descuenta lo que no es tuyo.</p>
        </Card>
      )}

      <MarcasPanel marcas={panel.marcas} libres={panel.libres} />

      <GastoForm />

      <Section title="Gastos del mes">
        <div className="space-y-3">
          {d.gastos.length === 0 && <EmptyState title="Sin gastos" text="Registra el primero con + Nuevo gasto." />}
          {d.gastos.map((g) => (
            <Card key={g.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className={"font-semibold text-forest" + (g.voided_at ? " line-through opacity-60" : "")}>{g.category}</p>
                  <p className="text-sm text-coffee/70">{g.fecha}{g.description ? " · " + g.description : ""}</p>
                </div>
                <p className={"font-semibold text-forest" + (g.voided_at ? " line-through opacity-60" : "")}>{fmt(Number(g.amount))}</p>
              </div>
              <div className="mt-3">
                {g.voided_at ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Etiqueta clase="bg-red-50 text-red-800" punto="bg-red-600">Anulado</Etiqueta>
                    <span className="text-sm text-coffee">{g.void_reason}</span>
                  </div>
                ) : (
                  <GastoAnular id={g.id} />
                )}
              </div>
            </Card>
          ))}
        </div>
      </Section>
    </div>
  );
}
