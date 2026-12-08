import { ShoppingBag } from "lucide-react";
import { usuarioActual } from "../../lib/guard";
import { cargarDashboard } from "../../lib/services/dashboard";
import { cargarFinanzas } from "../../lib/services/finanzas";
import SalesChart from "../../components/admin/SalesChart";
import { PageHeader, Card, StatCard, Section, Boton } from "../../components/admin/ui";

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
  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" subtitle={"Hola, " + u.name + ". Resumen de tu tienda."}>
        <Boton href="/admin/venta-rapida">
          <ShoppingBag size={18} />
          Nueva venta
        </Boton>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Cobrado hoy" value={bs(d.hoy)} hint="Pagos verificados" />
        <StatCard label="Cobrado del mes" value={bs(d.mes)} hint="Pagos verificados" />
        <div className="col-span-2 lg:col-span-1">
          <StatCard label="Ganancia del mes" value={fin ? bs(fin.ganancia) : u.role === "admin" ? "FIN-ERR" : "Solo admin"} hint={fin ? "Cobrado - lo que te costo - gastos" : u.role === "admin" ? "No se pudo calcular. Avisa al desarrollador" : "Solo el administrador la ve"} tone={fin && fin.ganancia < 0 ? "alerta" : "forest"} />
        </div>
      </div>

      <Section title="Cobrado en los ultimos 7 dias">
        <Card><SalesChart data={d.semana} /></Card>
      </Section>

      <Section title="Stock disponible">
        <Card className="p-2">
          <ul className="divide-y divide-beige-dark text-sm text-coffee">
            {d.stock.filter((s) => s.modalidad === "stock" || s.modalidad === "hybrid").map((s) => {
              const sin = s.stock === 0 && s.modalidad === "stock";
              const bajo = !sin && s.minimo > 0 && s.stock <= s.minimo;
              const punto = sin ? "bg-red-500" : bajo ? "bg-amber-500" : "bg-green-500";
              const color = sin ? "text-red-700" : bajo ? "text-amber-800" : "text-forest";
              return (
                <li key={s.id} className="flex min-h-[44px] items-center gap-3 px-2 py-2">
                  <span className={"h-2.5 w-2.5 shrink-0 rounded-full " + punto} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate">{s.producto}</p>
                    {s.minimo > 0 && <p className="text-xs text-coffee/60">Avisar bajo {s.minimo}</p>}
                  </div>
                  <span className={"text-base font-bold " + color}>{s.stock}</span>
                </li>
              );
            })}
          </ul>
        </Card>
      </Section>
    </div>
  );
}
