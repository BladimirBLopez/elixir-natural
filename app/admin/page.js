import Link from "next/link";
import { usuarioActual } from "../../lib/guard";
import { cargarDashboard } from "../../lib/services/dashboard";
import { cargarFinanzas } from "../../lib/services/finanzas";
import SalesChart from "../../components/admin/SalesChart";
import { PageHeader, Card, StatCard, Section } from "../../components/admin/ui";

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
  const bajos = d.stock.filter((s) => s.minimo > 0 && s.stock > 0 && s.stock <= s.minimo);

  const avisos = [];
  if (d.sinCobrarN > 0) {
    avisos.push({ t: d.sinCobrarN + (d.sinCobrarN === 1 ? " pedido sin cobrar (" : " pedidos sin cobrar (") + bs(d.sinCobrarTotal) + ")", href: "/admin/pedidos", rojo: true });
  }
  if (d.porEntregar > 0) {
    avisos.push({ t: d.porEntregar + (d.porEntregar === 1 ? " pedido cobrado por entregar" : " pedidos cobrados por entregar"), href: "/admin/pedidos?estado=preparando", rojo: false });
  }
  if (d.sinCobrarViejos > 0) {
    avisos.push({ t: d.sinCobrarViejos + (d.sinCobrarViejos === 1 ? " pedido sin cobrar hace mas de 1 dia (retiene stock)" : " pedidos sin cobrar hace mas de 1 dia (retienen stock)"), href: "/admin/pedidos", rojo: true });
  }
  if (d.sinCosto > 0) {
    avisos.push({ t: d.sinCosto + (d.sinCosto === 1 ? " formato sin 'Lo que te cuesta' (la ganancia sale inflada)" : " formatos sin 'Lo que te cuesta' (la ganancia sale inflada)"), href: "/admin/productos", rojo: false });
  }
  if (d.vencidos > 0) {
    avisos.push({ t: d.vencidos + (d.vencidos === 1 ? " lote vencido con stock" : " lotes vencidos con stock"), href: "/admin/inventario", rojo: true });
  }
  if (d.porVencer > 0) {
    avisos.push({ t: d.porVencer + (d.porVencer === 1 ? " lote vence en 7 dias" : " lotes vencen en 7 dias"), href: "/admin/inventario", rojo: false });
  }
  if (sinStock.length > 0) {
    avisos.push({ t: sinStock.length + (sinStock.length === 1 ? " presentacion sin stock" : " presentaciones sin stock"), href: "/admin/inventario", rojo: true });
  }
  if (bajos.length > 0) {
    avisos.push({ t: bajos.length + (bajos.length === 1 ? " presentacion bajo el minimo" : " presentaciones bajo el minimo"), href: "/admin/inventario", rojo: false });
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" subtitle={"Hola, " + u.name + ". Resumen de tu tienda."} />

      <Section title="Requiere atencion">
        <Card>
          {avisos.length === 0 ? (
            <p className="text-sm font-semibold text-forest">Todo en orden</p>
          ) : (
            <ul className="divide-y divide-beige-dark text-sm">
              {avisos.map((a) => (
                <li key={a.t}>
                  <Link href={a.href} className="flex items-center justify-between gap-2 py-2">
                    <span className={"font-semibold " + (a.rojo ? "text-red-700" : "text-amber-800")}>{a.t}</span>
                    <span className="text-coffee/60">Ver</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </Section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Cobrado hoy" value={bs(d.hoy)} hint="Pagos verificados" />
        <StatCard label="Cobrado del mes" value={bs(d.mes)} hint="Pagos verificados" />
        <div className="col-span-2 lg:col-span-1">
          <StatCard label="Ganancia del mes" value={fin ? bs(fin.ganancia) : u.role === "admin" ? "FIN-ERR" : "Solo admin"} hint={fin ? "Ingresos verificados - costo - gastos" : u.role === "admin" ? "No se pudo calcular. Avisa al desarrollador" : "Solo el administrador la ve"} tone={fin && fin.ganancia < 0 ? "alerta" : "forest"} />
        </div>
      </div>

      <Section title="Cobrado en los ultimos 7 dias">
        <Card><SalesChart data={d.semana} /></Card>
      </Section>

      <Section title="Stock disponible">
        <Card>
          <ul className="divide-y divide-beige-dark text-sm text-coffee">
            {d.stock.map((s) => {
              const malo = s.stock === 0 || (s.minimo > 0 && s.stock <= s.minimo);
              return (
                <li key={s.id} className="flex justify-between gap-2 py-2">
                  <span>{s.producto}</span>
                  <span className={"font-semibold " + (malo ? "text-red-700" : "text-forest")}>
                    {s.stock}
                    {s.minimo > 0 && <span className="ml-1 text-xs font-normal text-coffee/60">(minimo {s.minimo})</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      </Section>
    </div>
  );
}
