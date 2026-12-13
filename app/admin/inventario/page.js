import MermaForm from "../../../components/admin/MermaForm";
import { usuarioActual } from "../../../lib/guard";
import { cargarInventario, cargarMovimientos } from "../../../lib/services/inventario";
import { nombreModalidad } from "../../../lib/comercial.mjs";
import NuevoLoteForm from "../../../components/admin/NuevoLoteForm";
import ContarStockForm from "../../../components/admin/ContarStockForm";
import PerdidaForm from "../../../components/admin/PerdidaForm";
import { Boxes, AlertTriangle, CheckCircle } from "lucide-react";
import { PageHeader, Card, Section, EmptyState, Etiqueta, Boton } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inventario | Admin" };

function estadoLote(l) {
  if (l.status === "blocked") return { t: "Bloqueado", c: "bg-red-100 text-red-800", d: "bg-red-500" };
  if (l.status === "expired" || l.dias_vence < 0) return { t: "Vencido", c: "bg-red-100 text-red-800", d: "bg-red-500" };
  if (l.status === "depleted") return { t: "Agotado", c: "bg-beige text-coffee", d: "bg-coffee/50" };
  const d = l.dias_vence;
  if (d === null) return { t: "Sin vencimiento", c: "bg-beige text-coffee", d: "bg-coffee/50" };
  if (d < 0) return { t: "Vencido", c: "bg-red-100 text-red-800", d: "bg-red-500" };
  if (d <= 7) return { t: "Vence en " + d + " d", c: "bg-amber-100 text-amber-800", d: "bg-amber-500" };
  return { t: "Vigente", c: "bg-green-100 text-green-800", d: "bg-green-500" };
}

const NOMBRE_MOV = {
  entrada: ["Entro stock", 1],
  salida: ["Salio", -1],
  merma: ["Se perdio o se dano", -1],
  reserva: ["Apartado por pedido", -1],
  liberacion: ["Apartado liberado", 1],
  ajuste: ["Conteo", 0],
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

  return (
    <div className="space-y-6">
      <PageHeader title="Inventario" subtitle="Stock, tandas y movimientos" />

      {alertas.length > 0 && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="flex items-center gap-2 font-semibold text-red-800">
            <AlertTriangle size={18} />
            {alertas.length === 1 ? "1 producto necesita reposicion" : alertas.length + " productos necesitan reposicion"}
          </p>
          <ul className="mt-2 space-y-1">
            {alertas.map((v) => (
              <li key={v.id} className="text-sm text-red-700">
                {v.producto} ({v.label}) — {v.stock === 0 ? "agotado" : "quedan " + v.stock}
              </li>
            ))}
          </ul>
        </div>
      )}

      {conProduccion.length > 0 && (
        <div className="rounded-2xl border border-honey/30 bg-honey/10 p-4">
          <p className="font-semibold text-forest">Falta preparar:</p>
          <ul className="mt-1 space-y-0.5">
            {conProduccion.map((v) => (
              <li key={v.id} className="text-sm text-coffee">
                {v.producto} ({v.label}) — {v.produccion_pendiente} {v.units_per_pack > 1 ? "presentaciones" : "unidades"}
              </li>
            ))}
          </ul>
        </div>
      )}

      {u.role === "admin" && (
        <Section title="Acciones">
          <div className="space-y-3">
            <Boton href="/admin/compras" variante="secundario">Compre mercaderia</Boton>
            <NuevoLoteForm variantes={variantes} />
            <PerdidaForm lotes={lotesVivos.filter((l) => Number(l.qty_available) > 0).map((l) => ({ id: Number(l.id), producto: l.producto, label: l.label, codigo: l.batch_code, max: Number(l.qty_available) }))} />
            <ContarStockForm lotes={lotesVivos.filter((l) => l.status !== "blocked").map((l) => ({ id: Number(l.id), producto: l.producto, label: l.label, codigo: l.batch_code, fisico: Number(l.fisico_estimado) }))} />
          </div>
        </Section>
      )}

      <Section title={"Stock por producto (" + conStock.length + ")"}>
        {conStock.length === 0 ? (
          <EmptyState icono={Boxes} title="Sin productos con stock" text="Agrega productos con modalidad stock o hibrido." />
        ) : (
          <Card>
            <ul className="divide-y divide-beige-dark text-sm text-coffee">
              {conStock.map((v) => (
                <li key={v.id} className="py-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-forest">{v.producto}</p>
                      <p className="text-xs text-coffee/70">{v.label} · {nombreModalidad(v.modalidad)}</p>
                    </div>
                    {v.stock === 0 ? (
                      <Etiqueta clase="bg-red-100 text-red-800" punto="bg-red-500">Agotado</Etiqueta>
                    ) : v.min_stock > 0 && v.stock <= v.min_stock ? (
                      <Etiqueta clase="bg-amber-100 text-amber-800" punto="bg-amber-500">Bajo</Etiqueta>
                    ) : (
                      <Etiqueta clase="bg-green-100 text-green-800" punto="bg-green-500">OK</Etiqueta>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      ["En estante", v.fisico_estimado],
                      ["Para vender", v.stock],
                      ["Apartado", v.reservado],
                      ["No vendible", v.no_vendible]
                    ].map(([titulo, valor]) => (
                      <div key={titulo} className="rounded-lg bg-beige p-2">
                        <p className="text-xs text-coffee/70">{titulo}</p>
                        <p className="text-lg font-bold text-forest">{valor}</p>
                      </div>
                    ))}
                  </div>

                  {v.reserva_riesgo > 0 && (
                    <p className="mt-2 rounded-lg bg-red-50 p-2 text-xs text-red-700">
                      {v.reserva_riesgo} unidades apartadas en tandas bloqueadas o vencidas.
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </Section>

      {aEncargo.length > 0 && (
        <details className="rounded-2xl border border-beige-dark bg-white p-4 text-sm text-coffee">
          <summary className="min-h-[44px] cursor-pointer font-semibold text-forest">Por encargo ({aEncargo.length})</summary>
          <p className="mt-2 text-xs text-coffee/70">Estos productos se preparan cuando los piden. No llevan stock.</p>
          <ul className="mt-2 divide-y divide-beige-dark">
            {aEncargo.map((v) => (
              <li key={v.id} className="py-3">
                <p className="font-semibold text-forest">{v.producto}</p>
                <p className="text-xs text-coffee/70">{v.label} · {nombreModalidad(v.modalidad)}</p>
                <p className={v.produccion_pendiente > 0 ? "mt-1 text-sm font-semibold text-honey-dark" : "mt-1 text-xs text-coffee/70"}>
                  {v.produccion_pendiente > 0 ? "Falta preparar: " + v.produccion_pendiente : "Sin pedidos por preparar"}
                </p>
              </li>
            ))}
          </ul>
        </details>
      )}

      <Section title={"Tandas activas (" + lotesVivos.length + ")"}>
        {lotes.length === 0 && <EmptyState icono={Boxes} title="Sin tandas" text="Agrega la primera tanda para controlar stock y vencimientos." />}
        {lotesVivos.map((l) => {
          const e = estadoLote(l);
          return (
            <Card key={l.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-forest">{l.producto} · {l.label}</p>
                  <p className="text-xs text-coffee/70">Tanda {l.batch_code}</p>
                </div>
                <Etiqueta clase={e.c} punto={e.d}>{e.t}</Etiqueta>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-beige-dark pt-3 text-xs text-coffee/70">
                <p>Para vender<br /><span className="text-sm font-semibold text-forest">{l.disponible}</span></p>
                <p>Apartado<br /><span className="text-sm font-semibold text-forest">{l.reservado}</span></p>
                <p>En estante<br /><span className="text-sm font-semibold text-forest">{l.fisico_estimado}</span></p>
                <p>No vendible<br /><span className="text-sm font-semibold text-forest">{l.qty_available - l.disponible}</span></p>
                <p>Elaborado<br /><span className="text-sm font-semibold text-forest">{l.elaboracion || "-"}</span></p>
                <p>Vence<br /><span className="text-sm font-semibold text-forest">{l.vence || "-"}</span></p>
              </div>
              {l.reserva_riesgo > 0 && (
                <p className="mt-2 rounded-lg bg-red-50 p-2 text-xs text-red-700">
                  Revisa los pedidos apartados de esta tanda antes de entregar.
                </p>
              )}
              {l.storage_notes && <p className="mt-2 text-xs text-coffee/70">{l.storage_notes}</p>}
              {l.qty_available > 0 && <MermaForm loteId={l.id} max={l.qty_available} />}
            </Card>
          );
        })}
        {lotesVacios.length > 0 && (
          <details className="rounded-xl border border-beige-dark bg-white p-3 text-sm text-coffee">
            <summary className="min-h-[44px] cursor-pointer font-medium text-forest">Tandas terminadas ({lotesVacios.length})</summary>
            <ul className="mt-2 space-y-1 text-xs text-coffee/70">
              {lotesVacios.map((l) => (
                <li key={l.id}>{l.producto} · {l.label} · Tanda {l.batch_code} · Vence: {l.vence || "-"}</li>
              ))}
            </ul>
          </details>
        )}
      </Section>

      <details className="rounded-2xl border border-beige-dark bg-white p-4 text-sm text-coffee">
        <summary className="min-h-[44px] cursor-pointer font-semibold text-forest">Movimientos recientes ({movimientos.length})</summary>
        {movimientos.length === 0 ? (
          <p className="mt-2 text-xs text-coffee/70">Todavia no hay movimientos.</p>
        ) : (
          <ul className="mt-2 divide-y divide-beige-dark">
            {movimientos.map((m) => {
              const x = lineaMov(m);
              return (
                <li key={m.id} className="flex items-start justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <p className="font-medium text-forest">{x.t} · {m.producto} ({m.label})</p>
                    <p className="text-xs text-coffee/70">Tanda {m.tanda || "-"} · {m.cuando}{m.quien ? " · " + m.quien : ""}</p>
                  </div>
                  <p className="shrink-0 font-bold text-forest">{x.n}</p>
                </li>
              );
            })}
          </ul>
        )}
      </details>
    </div>
  );
}
