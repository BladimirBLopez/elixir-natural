import Link from "next/link";
import { ShoppingBag, ClipboardList, Package, Boxes, Factory, ChevronRight, AlertTriangle } from "lucide-react";
import { usuarioActual } from "../../lib/guard";
import { cargarDashboard } from "../../lib/services/dashboard";
import { cargarFinanzas } from "../../lib/services/finanzas";
import { listarPedidos, listarProduccion } from "../../lib/services/pedidos-admin";
import SalesChart from "../../components/admin/SalesChart";
import StockPorMarca from "../../components/admin/StockPorMarca";
import { PageHeader, Card, StatCard, Section, Boton } from "../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard | Admin" };

const bs = (n) => "Bs " + Number(n).toLocaleString("es-BO");

function Atajo({ href, icono: Icon, titulo, detalle, alerta }) {
  return (
    <Link href={href} className={"flex items-center gap-3 rounded-2xl border p-4 transition-colors hover:shadow-sm " + (alerta ? "border-honey/30 bg-honey/10 hover:bg-honey/20" : "border-beige-dark bg-white hover:border-honey")}>
      <Icon size={22} className={"shrink-0 " + (alerta ? "text-honey-dark" : "text-forest")} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-forest">{titulo}</p>
        {detalle && <p className="text-xs text-coffee/70">{detalle}</p>}
      </div>
      <ChevronRight size={18} className="shrink-0 text-coffee/40" />
    </Link>
  );
}

export default async function AdminHome() {
  const u = await usuarioActual();
  const [d, pedidos, produccion] = await Promise.all([
    cargarDashboard(),
    listarPedidos(),
    listarProduccion()
  ]);

  let fin = null;
  if (u.role === "admin") {
    try { fin = await cargarFinanzas(); } catch { fin = null; }
  }

  const pendientes = pedidos.filter((p) => p.estado === "pendiente").length;
  const preparando = pedidos.filter((p) => p.estado === "preparando").length;
  const sinPago = pedidos.filter((p) => p.pago === "pendiente" && p.estado !== "cancelado").length;
  const porPreparar = produccion.filter(
    (x) => ["planificado", "pendiente"].includes(x.situacion)
  ).reduce((n, x) => n + x.cantidad, 0);

  const hayTareas = pendientes > 0 || porPreparar > 0 || sinPago > 0 || preparando > 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" subtitle={"Hola, " + u.name}>
        <Boton href="/admin/venta-rapida">
          <ShoppingBag size={18} />
          Nueva venta
        </Boton>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Cobrado hoy" value={bs(d.hoy)} hint="Pagos verificados" />
        <StatCard label="Cobrado del mes" value={bs(d.mes)} hint="Pagos verificados" />
        <div className="col-span-2 lg:col-span-1">
          <StatCard label="Ganancia del mes" value={fin ? bs(fin.ganancia) : u.role === "admin" ? "FIN-ERR" : "Solo admin"} hint={fin ? "Cobrado - lo que te costo - gastos" : u.role === "admin" ? "No se pudo calcular" : "Solo el administrador la ve"} tone={fin && fin.ganancia < 0 ? "alerta" : "forest"} />
        </div>
      </div>

      {hayTareas && (
        <Section title="Que hacer ahora">
          <div className="space-y-2">
            {pendientes > 0 && (
              <Atajo href="/admin/pedidos?estado=pendiente" icono={AlertTriangle} titulo={pendientes + " pedido(s) por confirmar"} detalle="Revisa y confirma los pedidos nuevos" alerta />
            )}
            {porPreparar > 0 && (
              <Atajo href="/admin/pedidos/preparar" icono={Factory} titulo={porPreparar + " unidades por preparar"} detalle="Mira la hoja de produccion" alerta />
            )}
            {sinPago > 0 && (
              <Atajo href="/admin/pedidos?estado=preparando" icono={ClipboardList} titulo={sinPago + " pedido(s) sin pago"} detalle="Registra los pagos recibidos" />
            )}
            {preparando > 0 && (
              <Atajo href="/admin/pedidos?estado=preparando" icono={ClipboardList} titulo={preparando + " en preparacion"} detalle="Marca los que ya estan listos" />
            )}
          </div>
        </Section>
      )}

      <Section title="Accesos rapidos">
        <div className="space-y-2">
          <Atajo href="/admin/venta-rapida" icono={ShoppingBag} titulo="Registrar venta en mostrador" />
          <Atajo href="/admin/productos" icono={Package} titulo="Ver productos" />
          <Atajo href="/admin/inventario" icono={Boxes} titulo="Ver inventario" />
        </div>
      </Section>

      <Section title="Cobrado en los ultimos 7 dias">
        <Card><SalesChart data={d.semana} /></Card>
      </Section>

      <Section title="Stock disponible">
        <Card className="p-2">
          <StockPorMarca stock={d.stock} marcas={d.marcas} />
        </Card>
      </Section>
    </div>
  );
}
