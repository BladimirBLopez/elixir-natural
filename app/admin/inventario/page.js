import MermaForm from "../../../components/admin/MermaForm";
import { usuarioActual } from "../../../lib/guard";
import { cargarInventario, cargarMovimientos } from "../../../lib/services/inventario";
import { nombreModalidad } from "../../../lib/comercial.mjs";
import NuevoLoteForm from "../../../components/admin/NuevoLoteForm";
import ContarStockForm from "../../../components/admin/ContarStockForm";
import PerdidaForm from "../../../components/admin/PerdidaForm";
import { Boxes, AlertTriangle, Package, ChevronRight } from "lucide-react";
import { PageHeader, Card, EmptyState, Etiqueta, Boton } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inventario | Admin" };

function estadoLote(l) {
  if (l.status === "blocked") return { t: "Bloqueado", c: "bg-red-100 text-red-800", d: "bg-red-500" };
  if (l.status === "expired" || l.dias_vence < 0) return { t: "Vencido", c: "bg-red-100 text-red-800", d: "bg-red-500" };
  if (l.status === "depleted") return { t: "Agotado", c: "bg-beige text-coffee", d: "bg-coffee/50" };
  const d = l.dias_vence;
  if (d === null) return { t: "Sin venc.", c: "bg-beige text-coffee", d: "bg-coffee/50" };
  if (d <= 7) return { t: d + "d", c: "bg-amber-100 text-amber-800", d: "bg-amber-500" };
  return { t: "OK", c: "bg-green-100 text-green-800", d: "bg-green-500" };
}

const NOMBRE_MOV = {
  entrada: ["Entró", 1], salida: ["Salió", -1], merma: ["Pérdida", -1],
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
  const esEncargo = (v) => ["make_to_order", "scheduled"].includes(v.modalidad);
  const conStock = variantes.filter((v) => !esEncargo(v));
  const aEncargo = variantes.filter(esEncargo);

  const alertas = conStock.filter(
    (v) => v.estado_producto === "published" &&
    ["stock", "hybrid"].includes(v.modalidad) &&
    (v.stock === 0 || (v.min_stock > 0 && v.stock <= v.min_stock))
  );
  const conProduccion = [...conStock, ...aEncargo].filter((v) => v.produccion_pendiente > 0);

  /* Resumen rápido */
  const totalDisponible = conStock.reduce((s, v) => s + Number(v.stock || 0), 0);
  const totalReservado = conStock.reduce((s, v) => s + Number(v.reservado || 0), 0);

  return (
    <div className="space-y-5">
      <PageHeader title="Inventario" subtitle={totalDisponible + " disponibles · " + totalReservado + " apartados"} />

      {/* ── Alertas: solo si hay ── */}
      {alertas.length > 0 && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-red-800">
            <AlertTriangle size={16} />
            {alertas.length === 1 ? "1 producto sin stock" : alertas.length + " productos sin stock"}
          </p>
          <ul className="mt-1 space-y-0.5">
            {alertas.map((v) => (
              <li key={v.id} className="text-xs text-red-700">
                {v.producto} ({v.label}) — {v.stock === 0 ? "agotado" : "quedan " + v.stock}
              </li>
            ))}
          </ul>
        </div>
      )}

      {conProduccion.length > 0 && (
        <div className="rounded-2xl border border-honey/30 bg-honey/10 p-3">
          <p className="text-sm font-semibold text-forest">Por preparar:</p>
          <ul className="mt-1 space-y-0.5">
            {conProduccion.map((v) => (
              <li key={v.id} className="text-xs text-coffee">
                {v.producto} ({v.label}) — {v.produccion_pendiente}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ── Stock por producto: simplificado ── */}
      {conStock.length === 0 ? (
        <EmptyState icono={Boxes} title="Sin productos con stock" text="Agrega productos con modalidad stock o híbrido." />
      ) : (
        <Card>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-coffee/60">Stock por producto</p>
          <ul className="divide-y divide-beige-dark text-sm">
            {conStock.map((v) => (
              <li key={v.id} className="py-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-forest">{v.producto}</p>
                    <p className="text-xs text-coffee/70">{v.label}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-forest">{v.stock}</span>
                    {v.stock === 0 ? (
                      <Etiqueta clase="bg-red-100 text-red-800" punto="bg-red-500">Agotado</Etiqueta>
                    ) : v.min_stock > 0 && v.stock <= v.min_stock ? (
                      <Etiqueta clase="bg-amber-100 text-amber-800" punto="bg-amber-500">Bajo</Etiqueta>
                    ) : null}
                  </div>
                </div>
                {(Number(v.reservado) > 0 || Number(v.no_vendible) > 0) && (
                  <p className="mt-1 text-xs text-coffee/60">
                    {Number(v.reservado) > 0 ? v.reservado + " apartados" : ""}
                    {Number(v.reservado) > 0 && Number(v.no_vendible) > 0 ? " · " : ""}
                    {Number(v.no_vendible) > 0 ? v.no_vendible + " no vendibles" : ""}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* ── Encargos: colapsado ── */}
      {aEncargo.length > 0 && (
        <details className="rounded-2xl border border-beige-dark bg-white p-3 text-sm">
          <summary className="min-h-[44px] cursor-pointer font-semibold text-forest flex items-center gap-2">
            <Package size={16} /> Por encargo ({aEncargo.length})
          </summary>
          <ul className="mt-2 divide-y divide-beige-dark">
            {aEncargo.map((v) => (
              <li key={v.id} className="flex items-center justify-between py-2">
                <div>
                  <p className="font-medium text-forest">{v.producto}</p>
                  <p className="text-xs text-coffee/70">{v.label}</p>
                </div>
                {v.produccion_pendiente > 0 && (
                  <span className="rounded-full bg-honey/20 px-2 py-0.5 text-xs font-semibold text-honey-dark">{v.produccion_pendiente} pendientes</span>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}

      {/* ── Tandas: simplificadas a 3 datos ── */}
      <details className="rounded-2xl border border-beige-dark bg-white p-3 text-sm" open>
        <summary className="min-h-[44px] cursor-pointer font-semibold text-forest">Tandas activas ({lotesVivos.length})</summary>
        {lotesVivos.length === 0 && lotes.length === 0 && (
          <p className="mt-2 text-xs text-coffee/70">Agrega la primera tanda para controlar stock.</p>
        )}
        <ul className="mt-2 divide-y divide-beige-dark">
          {lotesVivos.map((l) => {
            const e = estadoLote(l);
            return (
              <li key={l.id} className="py-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-forest">{l.producto} · {l.label}</p>
                    <p className="text-xs text-coffee/70">Tanda {l.batch_code}{l.vence ? " · Vence " + l.vence : ""}</p>
                  </div>
                  <Etiqueta clase={e.c} punto={e.d}>{e.t}</Etiqueta>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    ["Disponible", l.disponible],
                    ["Apartado", l.reservado],
                    ["En estante", l.fisico_estimado],
                  ].map(([t, v]) => (
                    <div key={t} className="rounded-lg bg-beige/60 py-1">
                      <p className="text-[11px] text-coffee/60">{t}</p>
                      <p className="text-sm font-bold text-forest">{v}</p>
                    </div>
                  ))}
                </div>
                {l.reserva_riesgo > 0 && (
                  <p className="rounded-lg bg-red-50 p-2 text-xs text-red-700">Revisar apartados de esta tanda.</p>
                )}
                {l.qty_available > 0 && <MermaForm loteId={l.id} max={l.qty_available} />}
              </li>
            );
          })}
        </ul>
        {lotesVacios.length > 0 && (
          <details className="mt-3 rounded-xl border border-beige-dark/50 p-2">
            <summary className="min-h-[36px] cursor-pointer text-xs font-medium text-coffee/60">Tandas terminadas ({lotesVacios.length})</summary>
            <ul className="mt-1 space-y-0.5 text-xs text-coffee/50">
              {lotesVacios.map((l) => (
                <li key={l.id}>{l.producto} · {l.label} · {l.batch_code}</li>
              ))}
            </ul>
          </details>
        )}
      </details>

      {/* ── Acciones admin: colapsadas ── */}
      {u.role === "admin" && (
        <details className="rounded-2xl border border-beige-dark bg-white p-3 text-sm">
          <summary className="min-h-[44px] cursor-pointer font-semibold text-forest flex items-center gap-2">
            Acciones de inventario <ChevronRight size={16} />
          </summary>
          <div className="mt-3 space-y-3">
            <NuevoLoteForm variantes={variantes} />
            <PerdidaForm lotes={lotesVivos.filter((l) => Number(l.qty_available) > 0).map((l) => ({ id: Number(l.id), producto: l.producto, label: l.label, codigo: l.batch_code, max: Number(l.qty_available) }))} />
            <ContarStockForm lotes={lotesVivos.filter((l) => l.status !== "blocked").map((l) => ({ id: Number(l.id), producto: l.producto, label: l.label, codigo: l.batch_code, fisico: Number(l.fisico_estimado) }))} />
            <Boton href="/admin/compras" variante="secundario">Compré mercadería</Boton>
          </div>
        </details>
      )}

      {/* ── Movimientos: colapsados ── */}
      <details className="rounded-2xl border border-beige-dark bg-white p-3 text-sm">
        <summary className="min-h-[44px] cursor-pointer font-semibold text-forest">Movimientos recientes ({movimientos.length})</summary>
        {movimientos.length === 0 ? (
          <p className="mt-2 text-xs text-coffee/70">Todavía no hay movimientos.</p>
        ) : (
          <ul className="mt-2 divide-y divide-beige-dark">
            {movimientos.map((m) => {
              const x = lineaMov(m);
              return (
                <li key={m.id} className="flex items-center justify-between gap-2 py-2">
                  <div className="min-w-0">
                    <p className="font-medium text-forest">{m.producto} ({m.label})</p>
                    <p className="text-xs text-coffee/60">{x.t} · {m.cuando}</p>
                  </div>
                  <span className={"shrink-0 font-bold " + (x.n.startsWith("-") ? "text-red-700" : "text-green-700")}>{x.n}</span>
                </li>
              );
            })}
          </ul>
        )}
      </details>
    </div>
  );
}
