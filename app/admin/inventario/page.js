import { usuarioActual } from "../../../lib/guard";
import { cargarInventario, cargarMovimientos } from "../../../lib/services/inventario";
import NuevoLoteForm from "../../../components/admin/NuevoLoteForm";
import ContarStockForm from "../../../components/admin/ContarStockForm";
import PerdidaForm from "../../../components/admin/PerdidaForm";
import { Search, AlertTriangle, Plus, Clock, ArrowDownCircle, ArrowUpCircle, ChevronDown } from "lucide-react";
import { PageHeader, Card, Boton } from "../../../components/admin/ui";
import InventarioFiltro from "../../../components/admin/InventarioFiltro";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inventario | Admin" };

function estadoLote(l) {
  if (l.status === "blocked") return { t: "Bloqueado", cls: "bg-red-100 text-red-800" };
  if (l.status === "expired" || l.dias_vence < 0) return { t: "Vencido", cls: "bg-red-100 text-red-800" };
  if (l.status === "depleted") return { t: "Agotado", cls: "bg-beige text-coffee/60" };
  const d = l.dias_vence;
  if (d === null) return { t: "Sin venc.", cls: "bg-beige text-coffee/60" };
  if (d <= 7) return { t: d + "d", cls: "bg-amber-100 text-amber-800" };
  return { t: "OK", cls: "bg-green-100 text-green-800" };
}

const NOMBRE_MOV = {
  entrada: ["Entrada", 1], salida: ["Salida", -1], merma: ["Pérdida", -1],
  reserva: ["Apartado", -1], liberacion: ["Liberado", 1], ajuste: ["Conteo", 0],
};
function lineaMov(m) {
  const [t, s] = NOMBRE_MOV[m.tipo] || [m.tipo, 1];
  const q = Number(m.qty);
  const n = s === 0 ? q : s * q;
  return { t, n: (n > 0 ? "+" : "") + n };
}

export default async function AdminInventario() {
  const u = await usuarioActual();
  const { variantes, lotes } = await cargarInventario();
  let movimientos = [];
  try { movimientos = await cargarMovimientos(); } catch {}

  const esVacio = (l) => Number(l.qty_available) === 0 && Number(l.reservado) === 0;
  const lotesVivos = lotes.filter((l) => !esVacio(l));
  const lotesVacios = lotes.filter(esVacio);

  const totalDisponible = variantes.reduce((s, v) => s + Number(v.stock || 0), 0);
  const totalReservado = variantes.reduce((s, v) => s + Number(v.reservado || 0), 0);

  const alertas = variantes.filter(
    (v) => v.estado_producto === "published" &&
    ["stock", "hybrid"].includes(v.modalidad) &&
    (v.stock === 0 || (v.min_stock > 0 && v.stock <= v.min_stock))
  );

  /* Datos para el componente cliente */
  const productosData = variantes.map((v) => ({
    id: v.id,
    producto: v.producto,
    label: v.label,
    stock: Number(v.stock || 0),
    reservado: Number(v.reservado || 0),
    noVendible: Number(v.no_vendible || 0),
    modalidad: v.modalidad,
    minStock: Number(v.min_stock || 0),
    produccionPendiente: Number(v.produccion_pendiente || 0),
  }));

  const thCls = "px-3 py-2.5 text-left text-[11px] font-bold uppercase tracking-widest text-coffee/40";
  const thR = "px-3 py-2.5 text-right text-[11px] font-bold uppercase tracking-widest text-coffee/40";

  return (
    <div className="space-y-4">
      <PageHeader title="Inventario" subtitle={totalDisponible + " disponibles · " + totalReservado + " apartados"}>
        {u.role === "admin" && <Boton href="/admin/compras" variante="secundario">Compré mercadería</Boton>}
      </PageHeader>

      {/* ── Métricas rápidas ── */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl border-2 border-beige-dark bg-white p-3 text-center">
          <p className="text-2xl font-bold text-forest">{totalDisponible}</p>
          <p className="text-[11px] font-semibold text-coffee/50">Disponible</p>
        </div>
        <div className="rounded-2xl border-2 border-beige-dark bg-white p-3 text-center">
          <p className="text-2xl font-bold text-honey-dark">{totalReservado}</p>
          <p className="text-[11px] font-semibold text-coffee/50">Apartado</p>
        </div>
        <div className="rounded-2xl border-2 border-beige-dark bg-white p-3 text-center">
          <p className={"text-2xl font-bold " + (alertas.length > 0 ? "text-red-600" : "text-forest")}>{alertas.length}</p>
          <p className="text-[11px] font-semibold text-coffee/50">Alertas</p>
        </div>
      </div>

      {/* ── Alerta stock bajo ── */}
      {alertas.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border-2 border-red-200 bg-red-50 p-3">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-red-600" />
          <div className="text-sm">
            <p className="font-bold text-red-800">Stock bajo o agotado</p>
            {alertas.map((v) => (
              <p key={v.id} className="text-red-700">{v.producto} ({v.label}) — {v.stock === 0 ? "agotado" : v.stock + " quedan"}</p>
            ))}
          </div>
        </div>
      )}

      {/* ── TABLA MAESTRA: Todos los productos ── */}
      <Card className="overflow-hidden p-0">
        <div className="border-b-2 border-beige-dark bg-beige/30 px-4 py-3">
          <p className="text-sm font-bold text-forest-dark">Todos los productos ({variantes.length})</p>
        </div>
        <InventarioFiltro productos={productosData} />
      </Card>

      {/* ── TABLA: Tandas ── */}
      <Card className="overflow-hidden p-0">
        <div className="border-b-2 border-beige-dark bg-beige/30 px-4 py-3">
          <p className="text-sm font-bold text-forest-dark">Tandas activas ({lotesVivos.length})</p>
        </div>
        {lotesVivos.length === 0 ? (
          <p className="p-4 text-center text-sm text-coffee/50">Agrega la primera tanda para controlar stock.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-beige-dark">
                  <th className={thCls}>Producto</th>
                  <th className={thCls + " hidden sm:table-cell"}>Tanda</th>
                  <th className={thR}>Disp.</th>
                  <th className={thR}>Apart.</th>
                  <th className={thR + " hidden sm:table-cell"}>Estante</th>
                  <th className={thCls + " text-center"}>Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-dark">
                {lotesVivos.map((l) => {
                  const e = estadoLote(l);
                  return (
                    <tr key={l.id} className={"transition-colors hover:bg-beige/20" + (l.reserva_riesgo > 0 ? " bg-red-50/50" : "")}>
                      <td className="px-3 py-2.5">
                        <p className="font-semibold text-forest-dark">{l.producto}</p>
                        <p className="text-xs text-coffee/40">{l.label}</p>
                        <p className="text-xs text-coffee/30 sm:hidden">{l.batch_code}{l.vence ? " · " + l.vence : ""}</p>
                      </td>
                      <td className="hidden px-3 py-2.5 sm:table-cell">
                        <p className="font-medium text-coffee/70">{l.batch_code}</p>
                        {l.vence && <p className="text-xs text-coffee/40">Vence {l.vence}</p>}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-forest">{l.disponible}</td>
                      <td className="px-3 py-2.5 text-right text-coffee/70">{l.reservado}</td>
                      <td className="hidden px-3 py-2.5 text-right text-coffee/60 sm:table-cell">{l.fisico_estimado}</td>
                      <td className="px-3 py-2.5 text-center">
                        <span className={"inline-block rounded-full px-2 py-0.5 text-[11px] font-bold " + e.cls}>{e.t}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {lotesVacios.length > 0 && (
          <details className="border-t border-beige-dark px-4 py-2">
            <summary className="cursor-pointer text-xs font-medium text-coffee/40 flex items-center gap-1">
              <ChevronDown size={14} /> {lotesVacios.length} terminadas
            </summary>
            <ul className="mt-1 space-y-0.5 text-xs text-coffee/30 pb-2">
              {lotesVacios.map((l) => <li key={l.id}>{l.producto} · {l.label} · {l.batch_code}</li>)}
            </ul>
          </details>
        )}
      </Card>

      {/* ── Acciones ── */}
      {u.role === "admin" && (
        <Card>
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-coffee/40">Acciones rápidas</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <NuevoLoteForm variantes={variantes} />
            <PerdidaForm lotes={lotesVivos.filter((l) => Number(l.qty_available) > 0).map((l) => ({ id: Number(l.id), producto: l.producto, label: l.label, codigo: l.batch_code, max: Number(l.qty_available) }))} />
            <ContarStockForm lotes={lotesVivos.filter((l) => l.status !== "blocked").map((l) => ({ id: Number(l.id), producto: l.producto, label: l.label, codigo: l.batch_code, fisico: Number(l.fisico_estimado) }))} />
          </div>
        </Card>
      )}

      {/* ── Movimientos ── */}
      <details className="rounded-2xl border-2 border-beige-dark bg-white">
        <summary className="flex min-h-[48px] cursor-pointer items-center gap-2 px-4 py-3 font-bold text-forest">
          <Clock size={16} /> Historial ({movimientos.length})
        </summary>
        {movimientos.length === 0 ? (
          <p className="px-4 pb-4 text-sm text-coffee/50">Sin movimientos aún.</p>
        ) : (
          <div className="overflow-x-auto border-t border-beige-dark">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-beige-dark bg-beige/20">
                  <th className={thCls}>Producto</th>
                  <th className={thCls}>Tipo</th>
                  <th className={thR}>Cant.</th>
                  <th className={thCls + " hidden sm:table-cell"}>Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-dark">
                {movimientos.map((m) => {
                  const x = lineaMov(m);
                  const neg = x.n.startsWith("-");
                  return (
                    <tr key={m.id} className="hover:bg-beige/20 transition-colors">
                      <td className="px-3 py-2">
                        <p className="font-medium text-forest-dark">{m.producto}</p>
                        <p className="text-xs text-coffee/40">{m.label}</p>
                      </td>
                      <td className="px-3 py-2">
                        <span className={"inline-flex items-center gap-1 text-xs font-bold " + (neg ? "text-red-600" : "text-green-600")}>
                          {neg ? <ArrowDownCircle size={12} /> : <ArrowUpCircle size={12} />} {x.t}
                        </span>
                      </td>
                      <td className={"px-3 py-2 text-right font-bold " + (neg ? "text-red-600" : "text-green-600")}>{x.n}</td>
                      <td className="hidden px-3 py-2 text-xs text-coffee/40 sm:table-cell">{m.cuando}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </details>
    </div>
  );
}
