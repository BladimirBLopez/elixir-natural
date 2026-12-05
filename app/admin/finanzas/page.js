import Link from "next/link";
import { exigirAdmin } from "../../../lib/guard";
import { cargarFinanzas } from "../../../lib/services/finanzas";
import { fmt } from "../../../lib/catalog";
import GastoForm from "../../../components/admin/GastoForm";
import GastoAnular from "../../../components/admin/GastoAnular";
import { PageHeader, Card, StatCard, Section, EmptyState } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Finanzas | Admin" };

export default async function AdminFinanzas({ searchParams }) {
  await exigirAdmin();
  const sp = await searchParams;
  const d = await cargarFinanzas(sp && sp.mes);

  return (
    <div className="space-y-6">
      <PageHeader title="Finanzas" subtitle={"Mes " + d.mes + ". Ganancia = ingresos - costo de lo vendido - gastos."} />
      <div className="flex gap-3 text-sm">
        <Link href={"/admin/finanzas?mes=" + d.ant} className="rounded-lg border border-beige-dark px-3 py-1 text-coffee">Mes anterior</Link>
        {d.mes < d.actual && (
          <Link href={"/admin/finanzas?mes=" + d.sig} className="rounded-lg border border-beige-dark px-3 py-1 text-coffee">Mes siguiente</Link>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Ingresos" value={fmt(d.ingresos)} hint="Solo pagos verificados" />
        <StatCard label="Costo de lo vendido" value={fmt(d.costo)} />
        <StatCard label="Gastos" value={fmt(d.totalGastos)} />
        <StatCard label="Ganancia" value={fmt(d.ganancia)} tone={d.ganancia < 0 ? "alerta" : "forest"} />
      </div>

      {d.sinCosto > 0 && (
        <p className="rounded bg-amber-100 px-3 py-2 text-xs text-amber-800">
          Ojo: se vendieron {d.sinCosto} unidades con costo 0. La ganancia sale inflada hasta cargar los costos con una compra.
        </p>
      )}
      {d.sinPagoN > 0 && (
        <p className="rounded bg-amber-100 px-3 py-2 text-xs text-amber-800">
          Hay {d.sinPagoN} pedidos no anulados (Bs {d.sinPagoTotal.toFixed(2)}) sin pago verificado. No suman a ingresos hasta tener la regla de pagos.
        </p>
      )}

      <GastoForm />

      <Section title="Gastos del mes">
        {d.gastos.length === 0 && <EmptyState title="Sin gastos" text="Registra el primero con + Nuevo gasto." />}
        {d.gastos.map((g) => (
          <Card key={g.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className={"font-semibold text-forest" + (g.voided_at ? " line-through opacity-60" : "")}>{g.category}</p>
                <p className="text-xs text-coffee/70">{g.fecha}{g.description ? " · " + g.description : ""}</p>
              </div>
              <p className={"font-semibold text-forest" + (g.voided_at ? " line-through opacity-60" : "")}>{fmt(Number(g.amount))}</p>
            </div>
            <div className="mt-3">
              {g.voided_at ? (
                <p className="rounded bg-red-100 px-2 py-1 text-xs text-red-800">Anulado: {g.void_reason}</p>
              ) : (
                <GastoAnular id={g.id} />
              )}
            </div>
          </Card>
        ))}
      </Section>
    </div>
  );
}
