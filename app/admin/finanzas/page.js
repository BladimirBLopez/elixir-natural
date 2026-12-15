import Link from "next/link";
import { exigirAdmin } from "../../../lib/guard";
import { cargarFinanzas } from "../../../lib/services/finanzas";
import { fmt } from "../../../lib/catalog";
import GastosPanel from "../../../components/admin/GastosPanel";
import MarcasPanel from "../../../components/admin/MarcasPanel";
import FinanzasTabs from "../../../components/admin/FinanzasTabs";
import { cargarComisiones, cargarPanelMarcas } from "../../../lib/services/comisiones";
import { PageHeader, Card, StatCard, claseBoton } from "../../../components/admin/ui";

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

  const avisos = [];
  if (sinCostoU > 0) {
    avisos.push(sinCostoU + " unidades (Bs " + sinCostoBs.toFixed(2) + ") se vendieron sin costo cargado. No entran en la ganancia porque no se sabe cuanto ganaste con ellas.");
  }
  if (d.sinPagoN > 0) {
    avisos.push("Hay " + d.sinPagoN + " pedidos (Bs " + d.sinPagoTotal.toFixed(2) + ") sin pago verificado. No suman a lo cobrado hasta registrar el pago.");
  }

  const gastosLista = d.gastos.map((g) => ({
    id: g.id,
    category: g.category,
    description: g.description || "",
    amount: Number(g.amount),
    fecha: g.fecha,
    anulado: !!g.voided_at,
    motivo: g.void_reason || "",
  }));

  const resumen = (
    <>
      <Card>
        <p className="font-semibold text-forest">Comisiones del mes</p>
        {m.filas.length === 0 && <p className="mt-1 text-sm text-coffee/70">Sin ventas de marcas este mes todavia.</p>}
        {m.filas.map((x) => (
          <p key={x.marca + x.pct} className="mt-1 text-sm text-coffee/70">
            {x.marca}: vendiste {fmt(x.venta)} y te quedas el {x.pct}% = {fmt(x.comision)}
          </p>
        ))}
        <p className="mt-2 text-xs text-coffee/60">Cobrado incluye lo de las marcas, pero la ganancia ya descuenta lo que no es tuyo.</p>
      </Card>
      <StatCard label="Compras del mes" value={fmt(d.compras)} hint="Plata que saliste a comprar insumos. No se resta de la ganancia: ya esta en lo que te costo lo vendido." />
    </>
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Finanzas" subtitle="Ganancia = cobrado (solo lo que tiene costo cargado) menos costo y gastos." />

      <div className="flex items-center justify-between gap-2">
        <Link href={"/admin/finanzas?mes=" + d.ant} className={claseBoton("secundario")}>&lsaquo; Anterior</Link>
        <p className="text-base font-bold text-forest">{d.mes}</p>
        {d.mes < d.actual ? (
          <Link href={"/admin/finanzas?mes=" + d.sig} className={claseBoton("secundario")}>Siguiente &rsaquo;</Link>
        ) : (
          <span className="w-[110px]" />
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Cobrado" value={fmt(d.ingresos)} hint="Solo pagos verificados" />
        <StatCard label="Costo de lo vendido" value={fmt(d.costo)} />
        <StatCard label="Gastos" value={fmt(d.totalGastos)} />
        <StatCard label="Ganancia" value={fmt(gananciaTotal)} tone={gananciaTotal < 0 ? "alerta" : "forest"} />
      </div>

      {avisos.length > 0 && (
        <details className="rounded-xl border border-amber-200 bg-amber-50 text-sm text-amber-900">
          <summary className="cursor-pointer px-4 py-3 font-semibold">
            {avisos.length === 1 ? "1 aviso" : avisos.length + " avisos"} (toca para ver)
          </summary>
          <div className="space-y-2 px-4 pb-3">
            {avisos.map((a, i) => <p key={i}>{a}</p>)}
          </div>
        </details>
      )}

      <FinanzasTabs
        resumen={resumen}
        gastos={<GastosPanel gastos={gastosLista} total={d.totalGastos} />}
        marcas={<MarcasPanel marcas={panel.marcas} libres={panel.libres} />}
        nGastos={gastosLista.length}
        nMarcas={panel.marcas.length}
      />
    </div>
  );
}
