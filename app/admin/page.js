import Link from "next/link";
import { ShoppingBag, ClipboardList, Package, Boxes, Factory, ChevronRight, AlertTriangle, TrendingUp, DollarSign, Wallet } from "lucide-react";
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

function Tarea({ href, icono: Icon, titulo, detalle, alerta }) {
  return (
    <Link href={href} className={"flex items-center gap-3 rounded-2xl border-2 p-4 transition-all hover:shadow-md active:scale-[0.99] " + (alerta ? "border-honey/40 bg-honey/10 hover:border-honey" : "border-beige-dark bg-white hover:border-forest/30")}>
      <span className={"flex h-10 w-10 shrink-0 items-center justify-center rounded-xl " + (alerta ? "bg-honey/20 text-honey-dark" : "bg-forest/10 text-forest")}>
        <Icon size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold text-forest-dark">{titulo}</p>
        {detalle && <p className="text-xs text-coffee/60">{detalle}</p>}
      </div>
      <ChevronRight size={18} className="shrink-0 text-coffee/30" />
    </Link>
  );
}

function Rapido({ href, icono: Icon, titulo }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-xl border border-beige-dark bg-white p-3 transition-all hover:border-forest/30 hover:shadow-sm active:scale-[0.99]">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-forest/10 text-forest">
        <Icon size={16} />
      </span>
      <p className="text-sm font-semibold text-forest-dark">{titulo}</p>
      <ChevronRight size={16} className="ml-auto shrink-0 text-coffee/30" />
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
      <PageHeader title={"Hola, " + (u.name || "").split(" ")[0]} subtitle={new Date().toLocaleDateString("es-BO", { weekday: "long", day: "numeric", month: "long" })}>
        <Boton href="/admin/venta-rapida">
          <ShoppingBag size={18} /> Vender
        </Boton>
      </PageHeader>

      {/* ── Métricas ── */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Hoy" value={bs(d.hoy)} hint="Cobrado" icon={DollarSign} />
        <StatCard label="Este mes" value={bs(d.mes)} hint="Cobrado" icon={TrendingUp} />
        {u.role === "admin" && (
          <div className="col-span-2 lg:col-span-1">
            <StatCard label="Ganancia" value={fin ? bs(fin.ganancia) : "—"} hint={fin ? "Cobrado − costo − gastos" : "No disponible"} tone={fin && fin.ganancia < 0 ? "alerta" : "forest"} icon={Wallet} />
          </div>
        )}
      </div>

      {/* ── Tareas pendientes ── */}
      {hayTareas && (
        <Section title="Qué hacer ahora">
          <div className="space-y-2">
            {pendientes > 0 && <Tarea href="/admin/pedidos?estado=pendiente" icono={AlertTriangle} titulo={pendientes + " pedido(s) por confirmar"} detalle="Revisar y confirmar" alerta />}
            {porPreparar > 0 && <Tarea href="/admin/pedidos/preparar" icono={Factory} titulo={porPreparar + " unidades por preparar"} detalle="Hoja de producción" alerta />}
            {sinPago > 0 && <Tarea href="/admin/pedidos?estado=preparando" icono={ClipboardList} titulo={sinPago + " sin pago registrado"} detalle="Registrar pagos" />}
            {preparando > 0 && <Tarea href="/admin/pedidos?estado=preparando" icono={ClipboardList} titulo={preparando + " en preparación"} detalle="Marcar como listos" />}
          </div>
        </Section>
      )}

      {/* ── Accesos rápidos ── */}
      <Section title="Accesos rápidos">
        <div className="space-y-1.5">
          <Rapido href="/admin/venta-rapida" icono={ShoppingBag} titulo="Venta en mostrador" />
          <Rapido href="/admin/productos" icono={Package} titulo="Productos" />
          <Rapido href="/admin/inventario" icono={Boxes} titulo="Inventario" />
        </div>
      </Section>

      {/* ── Gráfica ── */}
      <Section title="Últimos 7 días">
        <Card><SalesChart data={d.semana} /></Card>
      </Section>

      {/* ── Stock ── */}
      <Section title="Stock disponible">
        <Card className="p-2">
          <StockPorMarca stock={d.stock} marcas={d.marcas} />
        </Card>
      </Section>
    </div>
  );
}
