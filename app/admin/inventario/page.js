import { usuarioActual } from "../../../lib/guard";
import { cargarInventario, cargarMovimientos } from "../../../lib/services/inventario";
import NuevoLoteForm from "../../../components/admin/NuevoLoteForm";
import ContarStockForm from "../../../components/admin/ContarStockForm";
import PerdidaForm from "../../../components/admin/PerdidaForm";
import { Package, AlertTriangle, ShoppingCart, Clock, ChevronDown } from "lucide-react";
import { PageHeader, Card, Boton } from "../../../components/admin/ui";
import InventarioFiltro from "../../../components/admin/InventarioFiltro";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inventario | Admin" };

export default async function AdminInventario() {
  const u = await usuarioActual();
  const { variantes, lotes } = await cargarInventario();
  let movimientos = [];
  try { movimientos = await cargarMovimientos(); } catch {}

  const lotesActivos = lotes.filter((l) => Number(l.qty_available) > 0 || Number(l.reservado) > 0);

  const totalDisponible = variantes.reduce((s, v) => s + Number(v.stock || 0), 0);
  const totalApartado = variantes.reduce((s, v) => s + Number(v.reservado || 0), 0);
  const alertas = variantes.filter(
    (v) => v.estado_producto === "published" &&
    ["stock", "hybrid"].includes(v.modalidad) &&
    (Number(v.stock) === 0 || (Number(v.min_stock) > 0 && Number(v.stock) <= Number(v.min_stock)))
  );

  const productosData = variantes.map((v) => ({
    id: v.id,
    producto: v.producto,
    label: v.label,
    stock: Number(v.stock || 0),
    reservado: Number(v.reservado || 0),
    modalidad: v.modalidad,
    minStock: Number(v.min_stock || 0),
    produccionPendiente: Number(v.produccion_pendiente || 0),
  }));

  const lotesParaPerdida = lotesActivos
    .filter((l) => Number(l.qty_available) > 0)
    .map((l) => ({ id: Number(l.id), producto: l.producto, label: l.label, codigo: l.batch_code, max: Number(l.qty_available) }));
  const lotesParaConteo = lotesActivos
    .filter((l) => l.status !== "blocked")
    .map((l) => ({ id: Number(l.id), producto: l.producto, label: l.label, codigo: l.batch_code, fisico: Number(l.fisico_estimado) }));

  const NOMBRE_MOV = {
    entrada: ["Entrada", 1], salida: ["Salida", -1], merma: ["Pérdida", -1],
    reserva: ["Apartado", -1], liberacion: ["Liberado", 1], ajuste: ["Conteo", 0],
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Inventario" subtitle="Tu stock actual" />

      {/* ── Números rápidos ── */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl border-2 border-beige-dark bg-white p-3 text-center">
          <Package size={18} className="mx-auto mb-1 text-forest" />
          <p className="text-2xl font-bold text-forest">{totalDisponible}</p>
          <p className="text-[11px] font-semibold text-coffee/50">Para vender</p>
        </div>
        <div className="rounded-2xl border-2 border-beige-dark bg-white p-3 text-center">
          <ShoppingCart size={18} className="mx-auto mb-1 text-honey-dark" />
          <p className="text-2xl font-bold text-honey-dark">{totalApartado}</p>
          <p className="text-[11px] font-semibold text-coffee/50">Apartado</p>
        </div>
        <div className={"rounded-2xl border-2 bg-white p-3 text-center " + (alertas.length > 0 ? "border-red-300 bg-red-50" : "border-beige-dark")}>
          <AlertTriangle size={18} className={"mx-auto mb-1 " + (alertas.length > 0 ? "text-red-600" : "text-coffee/30")} />
          <p className={"text-2xl font-bold " + (alertas.length > 0 ? "text-red-600" : "text-forest")}>{alertas.length}</p>
          <p className="text-[11px] font-semibold text-coffee/50">Reponer</p>
        </div>
      </div>

      {/* ── Alerta si hay productos por reponer ── */}
      {alertas.length > 0 && (
        <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-3">
          <p className="text-sm font-bold text-red-800 mb-1">Necesitas reponer:</p>
          {alertas.map((v) => (
            <p key={v.id} className="text-sm text-red-700">
              • {v.producto} ({v.label}) — {Number(v.stock) === 0 ? "se acabó" : "quedan " + v.stock}
            </p>
          ))}
        </div>
      )}

      {/* ── Tabla de productos ── */}
      <Card className="overflow-hidden p-0">
        <InventarioFiltro productos={productosData} />
      </Card>

      {/* ── Acciones (solo admin) ── */}
      {u.role === "admin" && (
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-coffee/40 px-1">Acciones</p>
          <NuevoLoteForm variantes={variantes} />
          <PerdidaForm lotes={lotesParaPerdida} />
          <ContarStockForm lotes={lotesParaConteo} />
          <Boton href="/admin/compras" variante="secundario" className="w-full">Registrar compra a proveedor</Boton>
        </div>
      )}

      {/* ── Tandas (colapsado) ── */}
      {lotesActivos.length > 0 && (
        <details className="rounded-2xl border-2 border-beige-dark bg-white">
          <summary className="flex min-h-[48px] cursor-pointer items-center gap-2 px-4 py-3 font-bold text-forest">
            <ChevronDown size={16} /> Tandas activas ({lotesActivos.length})
          </summary>
          <div className="border-t border-beige-dark divide-y divide-beige-dark">
            {lotesActivos.map((l) => {
              const vencido = l.status === "expired" || (l.dias_vence !== null && l.dias_vence < 0);
              const porVencer = !vencido && l.dias_vence !== null && l.dias_vence <= 7;
              return (
                <div key={l.id} className={"px-4 py-3 " + (vencido ? "bg-red-50/50" : "")}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-forest-dark truncate">{l.producto} · {l.label}</p>
                      <p className="text-xs text-coffee/40">{l.batch_code}{l.vence ? " · Vence " + l.vence : ""}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-lg font-bold text-forest">{l.disponible}</p>
                      {Number(l.reservado) > 0 && <p className="text-xs text-honey-dark">{l.reservado} apart.</p>}
                    </div>
                  </div>
                  {vencido && <p className="mt-1 text-xs font-bold text-red-600">Vencido</p>}
                  {porVencer && <p className="mt-1 text-xs font-bold text-amber-600">Vence en {l.dias_vence} días</p>}
                </div>
              );
            })}
          </div>
        </details>
      )}

      {/* ── Historial (colapsado) ── */}
      {movimientos.length > 0 && (
        <details className="rounded-2xl border-2 border-beige-dark bg-white">
          <summary className="flex min-h-[48px] cursor-pointer items-center gap-2 px-4 py-3 font-bold text-forest">
            <Clock size={16} /> Últimos movimientos ({movimientos.length})
          </summary>
          <div className="border-t border-beige-dark divide-y divide-beige-dark">
            {movimientos.map((m) => {
              const [nombre, signo] = NOMBRE_MOV[m.tipo] || [m.tipo, 1];
              const q = Number(m.qty);
              const n = signo === 0 ? q : signo * q;
              const positivo = n >= 0;
              return (
                <div key={m.id} className="flex items-center justify-between px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-forest-dark truncate">{m.producto} ({m.label})</p>
                    <p className="text-xs text-coffee/40">{nombre} · {m.cuando}</p>
                  </div>
                  <p className={"shrink-0 font-bold " + (positivo ? "text-green-600" : "text-red-600")}>
                    {positivo ? "+" : ""}{n}
                  </p>
                </div>
              );
            })}
          </div>
        </details>
      )}
    </div>
  );
}
