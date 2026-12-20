import Link from "next/link";
import {
  ShoppingBag, ClipboardList, Package, Boxes, Factory,
  ChevronRight, AlertTriangle, TrendingUp, DollarSign,
  Wallet, Settings, Users, ShoppingCart, Truck,
} from "lucide-react";
import { usuarioActual } from "../../lib/guard";
import { cargarDashboard } from "../../lib/services/dashboard";
import { cargarFinanzas } from "../../lib/services/finanzas";
import { listarPedidos, listarProduccion } from "../../lib/services/pedidos-admin";
import SalesChart from "../../components/admin/SalesChart";
import { PageHeader, Card, Boton } from "../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard | Admin" };

const bs = (n) => "Bs " + Number(n).toLocaleString("es-BO");

function Metrica({ label, valor, hint, icono: Icon, color = "text-forest" }) {
  return (
    <div className="rounded-2xl border border-beige-dark/80 bg-white p-4 shadow-sm relative overflow-hidden">
      {Icon && (
        <div className="absolute -right-1 -top-1 text-forest/[0.06]">
          <Icon size={48} strokeWidth={1.2} />
        </div>
      )}
      <p className="text-[11px] font-semibold uppercase tracking-wide text-coffee/50">{label}</p>
      <p className={"mt-1 text-2xl font-bold tracking-tight " + color}>{valor}</p>
      {hint && <p className="mt-0.5 text-[11px] text-coffee/40">{hint}</p>}
    </div>
  );
}

function TareaCard({ href, icono: Icon, titulo, detalle, cantidad, alerta }) {
  return (
    <Link href={href} className={"flex items-center gap-3 rounded-2xl border-2 p-3.5 transition-all hover:shadow-md active:scale-[0.98] " + (alerta ? "border-amber-200 bg-amber-50" : "border-beige-dark bg-white")}>
      <span className={"flex h-10 w-10 shrink-0 items-center justify-center rounded-xl " + (alerta ? "bg-amber-100 text-amber-700" : "bg-forest/10 text-forest")}>
        <Icon size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-forest-dark">{titulo}</p>
        {detalle && <p className="text-xs text-coffee/50">{detalle}</p>}
      </div>
      {cantidad != null && (
        <span className={"flex h-7 min-w-[28px] items-center justify-center rounded-full px-2 text-xs font-bold text-white " + (alerta ? "bg-amber-500" : "bg-forest")}>
          {cantidad}
        </span>
      )}
      <ChevronRight size={16} className="shrink-0 text-coffee/20" />
    </Link>
  );
}

function Acceso({ href, icono: Icon, titulo }) {
  return (
    <Link href={href} className="flex flex-col items-center gap-2 rounded-2xl border border-beige-dark bg-white p-4 transition-all hover:border-forest/30 hover:shadow-sm active:scale-[0.97]">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest/10 text-forest">
        <Icon size={22} />
      </span>
      <p className="text-xs font-semibold text-coffee-dark">{titulo}</p>
    </Link>
  );
}

export default async function AdminHome() {
  const u = await usuarioActual();
  const [d, pedidos, produccion] = await Promise.all([
    cargarDashboard(),
    listarPedidos(),
    listarProduccion(),
  ]);

  let fin = null;
  if (u.role === "admin") {
    try { fin = await cargarFinanzas(); } catch { fin = null; }
  }

  const sinPago = pedidos.filter(
    (p) => p.tarea === "cobrar"
  ).length;

  const porPreparar = pedidos.filter(
    (p) => p.tarea === "preparar"
  ).length;

  const porEntregar = pedidos.filter(
    (p) => ["recoger", "enviar"].includes(p.tarea)
  ).length;

  const enCamino = pedidos.filter(
    (p) => p.tarea === "en_camino"
  ).length;

  const porRevisar = pedidos.filter(
    (p) => p.tarea === "revisar"
  ).length;

  const unidadesPreparar = produccion.filter(
    (x) => x.situacion === "planificado"
  ).reduce((n, x) => n + x.cantidad, 0);

  const stockBajo = d.stock.filter(
    (s) => s.modalidad === "stock" && s.stock === 0
  ).length;

  const hayTareas = [
    sinPago, porPreparar, porEntregar,
    enCamino, porRevisar
  ].some((n) => n > 0);
  const hora = new Date().toLocaleTimeString("es-BO", { timeZone: "America/La_Paz", hour: "2-digit", minute: "2-digit" });
  const saludo = (() => {
    const h = Number(hora.split(":")[0]);
    if (h < 12) return "Buenos días";
    if (h < 18) return "Buenas tardes";
    return "Buenas noches";
  })();

  return (
    <div className="space-y-5">
      <PageHeader
        title={saludo + ", " + (u.name || "").split(" ")[0]}
        subtitle={new Date().toLocaleDateString("es-BO", { weekday: "long", day: "numeric", month: "long", timeZone: "America/La_Paz" })}
      >
        <Boton href="/admin/venta-rapida">
          <ShoppingBag size={18} /> Vender
        </Boton>
      </PageHeader>

      {/* ── Métricas ── */}
      <div className="grid grid-cols-2 gap-3">
        <Metrica label="Hoy" valor={bs(d.hoy)} icono={DollarSign} />
        <Metrica label="Este mes" valor={bs(d.mes)} icono={TrendingUp} />
        {u.role === "admin" && fin && (
          <Metrica
            label="Ganancia"
            valor={bs(fin.ganancia)}
            hint="Cobrado − costo − gastos"
            icono={Wallet}
            color={fin.ganancia < 0 ? "text-red-600" : "text-forest"}
          />
        )}
        {stockBajo > 0 && (
          <Metrica
            label="Sin stock"
            valor={stockBajo}
            hint="Productos agotados"
            icono={AlertTriangle}
            color="text-red-600"
          />
        )}
      </div>

      {/* Tareas operativas */}
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-coffee/50">
          Qué hacer ahora
        </p>

        {!hayTareas && (
          <p className="rounded-xl border border-beige-dark bg-white p-4 text-sm text-forest">
            No tienes pedidos pendientes de atención.
          </p>
        )}

        <TareaCard
          href="/admin/pedidos?tarea=cobrar"
          icono={Wallet}
          titulo="Por cobrar"
          detalle="Confirmar pagos recibidos"
          cantidad={sinPago}
          alerta={sinPago > 0}
        />

        <TareaCard
          href="/admin/pedidos?tarea=preparar"
          icono={Factory}
          titulo="Por preparar"
          detalle="Pedidos con elaboración pendiente"
          cantidad={porPreparar}
          alerta={porPreparar > 0}
        />

        {unidadesPreparar > 0 && (
          <Link
            href="/admin/pedidos/preparar"
            className="flex min-h-[44px] items-center justify-between rounded-xl border border-beige-dark bg-white px-4 py-2 text-sm font-semibold text-forest"
          >
            <span>
              Hoja de producción: {unidadesPreparar} presentaciones
            </span>
            <ChevronRight size={16} />
          </Link>
        )}

        <TareaCard
          href="/admin/pedidos?tarea=entregar"
          icono={Package}
          titulo="Por entregar"
          detalle="Coordinar envío o recojo"
          cantidad={porEntregar}
        />

        <TareaCard
          href="/admin/pedidos?tarea=en_camino"
          icono={Truck}
          titulo="En camino"
          detalle="Confirmar recepción del cliente"
          cantidad={enCamino}
        />

        <TareaCard
          href="/admin/pedidos?tarea=revisar"
          icono={ClipboardList}
          titulo="Por revisar"
          detalle="Pedidos que requieren revisión"
          cantidad={porRevisar}
          alerta={porRevisar > 0}
        />
      </div>

      {/* ── Accesos rápidos ── */}
      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-coffee/50">Accesos rápidos</p>
        <div className="grid grid-cols-4 gap-2">
          <Acceso href="/admin/venta-rapida" icono={ShoppingBag} titulo="Vender" />
          <Acceso href="/admin/pedidos" icono={ClipboardList} titulo="Pedidos" />
          <Acceso href="/admin/productos" icono={Package} titulo="Productos" />
          <Acceso href="/admin/inventario" icono={Boxes} titulo="Inventario" />
          <Acceso href="/admin/compras" icono={ShoppingCart} titulo="Compras" />
          <Acceso href="/admin/finanzas" icono={Wallet} titulo="Finanzas" />
          <Acceso href="/admin/clientes" icono={Users} titulo="Clientes" />
          {u.role === "admin" && <Acceso href="/admin/configuracion" icono={Settings} titulo="Config" />}
        </div>
      </div>

      {/* ── Gráfica ── */}
      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-coffee/50">Últimos 7 días</p>
        <Card><SalesChart data={d.semana} /></Card>
      </div>
    </div>
  );
}
