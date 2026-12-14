import { usuarioActual } from "../../../lib/guard";
import { cargarInventario, cargarMovimientos } from "../../../lib/services/inventario";
import NuevoLoteForm from "../../../components/admin/NuevoLoteForm";
import ContarStockForm from "../../../components/admin/ContarStockForm";
import PerdidaForm from "../../../components/admin/PerdidaForm";
import { Boxes, AlertTriangle, Package, ChevronRight, ArrowDownCircle, ArrowUpCircle, Clock } from "lucide-react";
import { PageHeader, Card, EmptyState, Etiqueta, Boton, Section } from "../../../components/admin/ui";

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
  const esEncargo = (v) => ["make_to_order", "scheduled"].includes(v.modalidad);
  const conStock = variantes.filter((v) => !esEncargo(v));
  const aEncargo = variantes.filter(esEncargo);

  const alertas = conStock.filter(
    (v) => v.estado_producto === "published" &&
    ["stock", "hybrid"].includes(v.modalidad) &&
    (v.stock === 0 || (v.min_stock > 0 && v.stock <= v.min_stock))
  );

  const totalDisponible = conStock.reduce((s, v) => s + Number(v.stock || 0), 0);
  const totalReservado = conStock.reduce((s, v) => s + Number(v.reservado || 0), 0);

  return (
    <div className="space-y-5">
      <PageHeader title="Inventario" subtitle={totalDisponible + " disponibles · " + totalReservado + " apartados"} />

      {/* ── Alertas ── */}
      {alertas.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border-2 border-red-200 bg-red-50 p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
            <AlertTriangle size={20} />
          </span>
          <div>
            <p className="font-bold text-red-800">
              {alertas.length === 1 ? "1 producto sin stock" : alertas.length + " productos sin stock"}
            </p>
            {alertas.map((v) => (
              <p key={v.id} className="text-sm text-red-700">
                {v.producto} ({v.label}) — {v.stock === 0 ? "agotado" : "quedan " + v.stock}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* ── 1. Stock por producto ── */}
      <Section title="Stock por producto">
        {conStock.length === 0 ? (
          <EmptyState icono={Boxes} title="Sin productos con stock" text="Agrega productos con modalidad stock o híbrido." />
        ) : (
          <Card>
            <ul className="divide-y divide-beige-dark">
              {conStock.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-bold text-forest-dark">{v.producto}</p>
                    <p className="text-xs text-coffee/60">{v.label}</p>
                    {(Number(v.reservado) > 0 || Number(v.no_vendible) > 0) && (
                      <p className="mt-0.5 text-xs text-coffee/50">
                        {Number(v.reservado) > 0 && v.reservado + " apartados"}
                        {Number(v.reservado) > 0 && Number(v.no_vendible) > 0 && " · "}
                        {Number(v.no_vendible) > 0 && v.no_vendible + " no vendibles"}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold text-forest">{v.stock}</span>
                    {v.stock === 0 ? (
                      <Etiqueta clase="bg-red-100 text-red-800" punto="bg-red-500">Agotado</Etiqueta>
                    ) : v.min_stock > 0 && v.stock <= v.min_stock ? (
                      <Etiqueta clase="bg-amber-100 text-amber-800" punto="bg-amber-500">Bajo</Etiqueta>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </Section>

      {/* ── 2. Por encargo ── */}
      {aEncargo.length > 0 && (
        <Section title={"Por encargo (" + aEncargo.length + ")"}>
          <Card>
            <ul className="divide-y divide-beige-dark">
              {aEncargo.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-bold text-forest-dark">{v.producto}</p>
                    <p className="text-xs text-coffee/60">{v.label}</p>
                  </div>
                  {v.produccion_pendiente > 0 && (
                    <Etiqueta clase="bg-honey/20 text-honey-dark" punto="bg-honey">{v.produccion_pendiente} pendientes</Etiqueta>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </Section>
      )}

      {/* ── 3. Tandas activas ── */}
      <Section title={"Tandas activas (" + lotesVivos.length + ")"}>
        {lotesVivos.length === 0 ? (
          <Card><p className="py-4 text-center text-sm text-coffee/60">Agrega la primera tanda para controlar stock.</p></Card>
        ) : (
          <div className="space-y-3">
            {lotesVivos.map((l) => {
              const e = estadoLote(l);
              return (
                <Card key={l.id}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-forest-dark">{l.producto} · {l.label}</p>
                      <p className="text-xs text-coffee/60">Tanda {l.batch_code}{l.vence ? " · Vence " + l.vence : ""}</p>
                    </div>
                    <Etiqueta clase={e.c} punto={e.d}>{e.t}</Etiqueta>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    {[
                      ["Disponible", l.disponible],
                      ["Apartado", l.reservado],
                      ["En estante", l.fisico_estimado],
                    ].map(([t, v]) => (
                      <div key={t} className="rounded-xl bg-beige/60 py-2">
                        <p className="text-[11px] font-medium text-coffee/50">{t}</p>
                        <p className="text-lg font-bold text-forest">{v}</p>
                      </div>
                    ))}
                  </div>
                  {l.reserva_riesgo > 0 && (
                    <p className="mt-2 rounded-lg bg-red-50 p-2 text-xs font-medium text-red-700">⚠ Revisar apartados de esta tanda</p>
                  )}
                </Card>
              );
            })}
          </div>
        )}

        {lotesVacios.length > 0 && (
          <details className="mt-3 rounded-2xl border border-beige-dark bg-white p-3">
            <summary className="min-h-[44px] cursor-pointer text-sm font-medium text-coffee/60">
              Tandas terminadas ({lotesVacios.length})
            </summary>
            <ul className="mt-2 space-y-1 text-xs text-coffee/50">
              {lotesVacios.map((l) => (
                <li key={l.id}>{l.producto} · {l.label} · {l.batch_code}</li>
              ))}
            </ul>
          </details>
        )}
      </Section>

      {/* ── 4. Acciones ── */}
      {u.role === "admin" && (
        <Section title="Acciones">
          <div className="space-y-3">
            <NuevoLoteForm variantes={variantes} />
            <PerdidaForm lotes={lotesVivos.filter((l) => Number(l.qty_available) > 0).map((l) => ({ id: Number(l.id), producto: l.producto, label: l.label, codigo: l.batch_code, max: Number(l.qty_available) }))} />
            <ContarStockForm lotes={lotesVivos.filter((l) => l.status !== "blocked").map((l) => ({ id: Number(l.id), producto: l.producto, label: l.label, codigo: l.batch_code, fisico: Number(l.fisico_estimado) }))} />
            <Boton href="/admin/compras" variante="secundario" className="w-full">Compré mercadería</Boton>
          </div>
        </Section>
      )}

      {/* ── 5. Movimientos recientes ── */}
      <details className="rounded-2xl border-2 border-beige-dark bg-white p-4">
        <summary className="min-h-[44px] cursor-pointer font-bold text-forest flex items-center gap-2">
          <Clock size={18} /> Movimientos recientes ({movimientos.length})
        </summary>
        {movimientos.length === 0 ? (
          <p className="mt-3 text-sm text-coffee/60">Todavía no hay movimientos.</p>
        ) : (
          <ul className="mt-3 divide-y divide-beige-dark">
            {movimientos.map((m) => {
              const x = lineaMov(m);
              const esNeg = x.n.startsWith("-");
              return (
                <li key={m.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3">
                    <span className={"flex h-8 w-8 shrink-0 items-center justify-center rounded-lg " + (esNeg ? "bg-red-100 text-red-600" : "bg-green-100 text-green-600")}>
                      {esNeg ? <ArrowDownCircle size={16} /> : <ArrowUpCircle size={16} />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-forest-dark">{m.producto} ({m.label})</p>
                      <p className="text-xs text-coffee/50">{x.t} · {m.cuando}</p>
                    </div>
                  </div>
                  <span className={"text-base font-bold " + (esNeg ? "text-red-700" : "text-green-700")}>{x.n}</span>
                </li>
              );
            })}
          </ul>
        )}
      </details>
    </div>
  );
}
