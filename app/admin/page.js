import { usuarioActual } from "../../lib/guard";
import { cargarDashboard } from "../../lib/services/dashboard";
import { cargarFinanzas } from "../../lib/services/finanzas";
import SalesChart from "../../components/admin/SalesChart";
import { PageHeader, Card, StatCard, Section, EmptyState } from "../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard | Admin" };

const bs = (n) => "Bs " + Number(n).toLocaleString("es-BO");

export default async function AdminHome() {
  const u = await usuarioActual();
  const d = await cargarDashboard();
  let fin = null;
  if (u.role === "admin") {
    try { fin = await cargarFinanzas(); } catch (e) { fin = null; }
  }
  const sinStock = d.stock.filter((s) => s.stock === 0);
  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" subtitle={"Hola, " + u.name + ". Resumen de tu tienda."} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Ventas de hoy" value={bs(d.hoy)} hint="Pedidos no anulados" />
        <StatCard label="Ventas del mes" value={bs(d.mes)} hint="Pedidos no anulados" />
        <StatCard label="Pedidos pendientes" value={String(d.pendientes)} tone={d.pendientes > 0 ? "alerta" : "forest"} />
        <StatCard label="Ganancia del mes" value={fin ? bs(fin.ganancia) : u.role === "admin" ? "FIN-ERR" : "Solo admin"} hint={fin ? "Ingresos verificados - costo - gastos" : u.role === "admin" ? "No se pudo calcular. Avisa al desarrollador" : "Solo el administrador la ve"} tone={fin && fin.ganancia < 0 ? "alerta" : "forest"} />
      </div>
      <Section title="Ventas de los ultimos 7 dias">
        <Card><SalesChart data={d.semana} /></Card>
      </Section>
      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Stock disponible">
          {sinStock.length > 0 && <p className="text-xs font-semibold text-red-700">{sinStock.length} presentacion(es) sin stock</p>}
          <Card>
            <ul className="divide-y divide-beige-dark text-sm text-coffee">
              {d.stock.map((s) => (
                <li key={s.producto} className="flex justify-between gap-2 py-2">
                  <span>{s.producto}</span>
                  <span className={"font-semibold " + (s.stock === 0 ? "text-red-700" : "text-forest")}>{s.stock}</span>
                </li>
              ))}
            </ul>
          </Card>
        </Section>
        <Section title="Proximos vencimientos">
          {d.vencen.length === 0 ? (
            <EmptyState title="Sin lotes con vencimiento" text="Cuando cargues lotes reales apareceran aqui." />
          ) : (
            <Card>
              <ul className="divide-y divide-beige-dark text-sm text-coffee">
                {d.vencen.map((v) => (
                  <li key={v.batch_code} className="flex justify-between gap-2 py-2">
                    <span>{v.producto} ({v.batch_code})</span>
                    <span className="font-semibold">{v.vence}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </Section>
      </div>
    </div>
  );
}
