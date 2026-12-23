import Link from "next/link";
import {
  ShoppingBag, ClipboardList, Package, Factory,
  ChevronRight, AlertTriangle, TrendingUp, DollarSign,
  Wallet, Truck,
} from "lucide-react";
import { usuarioActual } from "../../lib/guard";
import { cargarDashboard } from "../../lib/services/dashboard";
import { cargarFinanzas } from "../../lib/services/finanzas";
import { listarPedidos } from "../../lib/services/pedidos-admin";
import { cargarPorPreparar } from "../../lib/services/proveedores";
import SalesChart from "../../components/admin/SalesChart";
import { PageHeader, Card, Boton } from "../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard | Admin" };

const bs = (n) => "Bs " + Number(n).toLocaleString("es-BO");

function Metrica({ label, valor, hint, icono: Icon, color = "text-forest" }) {
  return (
    <div className="rounded-2xl border border-beige-dark bg-white p-4 shadow-sm relative">
      {Icon && (
        <span className={"absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl text-white " + (color === "text-red-600" ? "bg-red-600" : "bg-forest")}>
          <Icon size={18} />
        </span>
      )}
      <p className="text-[11px] font-semibold uppercase tracking-wide text-coffee/50">{label}</p>
      <p className={"mt-1 text-2xl font-bold tracking-tight " + color}>{valor}</p>
      {hint && <p className="mt-0.5 text-[11px] text-coffee/40">{hint}</p>}
    </div>
  );
}

function TareaCard({ href, icono: Icon, titulo, detalle, cantidad, alerta }) {
  return (
    <Link href={href} className={"flex items-center gap-3 rounded-2xl border p-3.5 shadow-sm transition-all hover:shadow-md active:scale-[0.98] " + (alerta ? "border-amber-400 bg-amber-50" : "border-beige-dark bg-white")}>
      <span className={"flex h-10 w-10 shrink-0 items-center justify-center rounded-xl " + (alerta ? "bg-amber-700 text-white" : "bg-forest text-white")}>
        <Icon size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-forest-dark">{titulo}</p>
        {detalle && <p className="text-xs text-coffee/50">{detalle}</p>}
      </div>
      {cantidad != null && (
        <span className={"flex h-7 min-w-[28px] items-center justify-center rounded-full px-2 text-xs font-bold text-white " + (alerta ? "bg-amber-700" : "bg-forest")}>
          {cantidad}
        </span>
      )}
      <ChevronRight size={16} className="shrink-0 text-coffee/20" />
    </Link>
  );
}

export default async function AdminHome() {
  const u = await usuarioActual();
  const [d, pedidos, grupos] = await Promise.all([
    cargarDashboard(),
    listarPedidos(),
    cargarPorPreparar(),
  ]);

  let fin = null;
  if (u.role === "admin") {
    try { fin = await cargarFinanzas(); } catch { fin = null; }
  }

  const n = (...tareas) => pedidos.filter((p) => tareas.includes(p.tarea)).length;
  const porPedir = grupos.filter((g) => g.afuera && g.faltaPedir).length;
  const atrasados = grupos.filter((g) => g.atrasado).length;

  // Una sola lista: solo aparece lo que hay que hacer
  const tareas = [
    { t: "Revisar comprobantes", d: "Mira tu banco y confirma", n: n("revisar_pago"), h: "/admin/pedidos?tarea=revisar_pago", i: Wallet, a: true },
    { t: "Confirmar pedidos", d: "Pagan en efectivo al recoger", n: n("confirmar"), h: "/admin/pedidos?tarea=confirmar", i: ClipboardList, a: true },
    { t: "Preparar y pedir", d: atrasados ? "Hay algo atrasado" : porPedir ? "Falta enviar a tu proveedor" : "Marca lo que ya llegó", n: grupos.length, h: "/admin/pedidos/preparar", i: Factory, a: atrasados > 0 || porPedir > 0 },
    { t: "Entregar", d: "Coordina el envío o el recojo", n: n("recoger", "enviar"), h: "/admin/pedidos?tarea=entregar", i: Package, a: true },
    { t: "En camino", d: "Márcalos cuando lleguen", n: n("en_camino"), h: "/admin/pedidos?tarea=en_camino", i: Truck },
    { t: "Esperando pago", d: "Se anulan solos si no pagan", n: n("cobrar"), h: "/admin/pedidos?tarea=cobrar", i: Wallet },
    { t: "Revisar pedidos", d: "Les falta una confirmación", n: n("revisar"), h: "/admin/pedidos?tarea=activos", i: ClipboardList, a: true },
  ].filter((x) => x.n > 0);

  const stockBajo = d.stock.filter(
    (s) => s.modalidad === "stock" && s.stock === 0
  ).length;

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

        {tareas.length === 0 && (
          <p className="rounded-xl border border-beige-dark bg-white p-4 text-sm text-forest">
            No tienes pedidos pendientes de atención.
          </p>
        )}
        {tareas.map((x) => <TareaCard key={x.t} href={x.h} icono={x.i} titulo={x.t} detalle={x.d} cantidad={x.n} alerta={!!x.a} />)}
      </div>

      {/* ── Gráfica ── */}
      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-coffee/50">Últimos 7 días</p>
        <Card><SalesChart data={d.semana} /></Card>
      </div>
    </div>
  );
}
