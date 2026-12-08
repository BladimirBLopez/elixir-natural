import MermaForm from "../../../components/admin/MermaForm";
import { usuarioActual } from "../../../lib/guard";
import { cargarInventario, cargarMovimientos } from "../../../lib/services/inventario";
import { nombreModalidad } from "../../../lib/comercial.mjs";
import NuevoLoteForm from "../../../components/admin/NuevoLoteForm";
import ContarStockForm from "../../../components/admin/ContarStockForm";
import PerdidaForm from "../../../components/admin/PerdidaForm";
import { Boxes } from "lucide-react";
import { PageHeader, Card, Section, EmptyState, Etiqueta, Boton } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inventario | Admin" };

function estadoLote(l) {
  if (l.status === "blocked") return { t: "Bloqueado", c: "bg-red-100 text-red-800", d: "bg-red-500" };
  if (l.status === "expired" || l.dias_vence < 0) {
    return {
      t: "Vencido",
      c: "bg-red-100 text-red-800",
      d: "bg-red-500"
    };
  }

  if (l.status === "depleted") return { t: "Agotado", c: "bg-beige text-coffee", d: "bg-coffee/50" };

  const d = l.dias_vence;
  if (d === null) return { t: "Sin vencimiento", c: "bg-beige text-coffee", d: "bg-coffee/50" };
  if (d < 0) return { t: "Vencido", c: "bg-red-100 text-red-800", d: "bg-red-500" };
  if (d <= 7) return { t: "Vence en " + d + " d", c: "bg-amber-100 text-amber-800", d: "bg-amber-500" };
  return { t: "Vigente", c: "bg-green-100 text-green-800", d: "bg-green-500" };
}

const NOMBRE_MOV = {
  entrada: ["Entró stock", 1],
  salida: ["Salió", -1],
  merma: ["Se perdió o se dañó", -1],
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
  return (
    <div className="space-y-6">
      <PageHeader title="Inventario" subtitle="Lo que tienes para vender, lo apartado y lo que falta preparar" />
      {u.role === "admin" ? (
        <div className="space-y-3">
          <Boton href="/admin/compras" variante="secundario">Compré mercadería</Boton>
          <NuevoLoteForm variantes={variantes} />
          <PerdidaForm lotes={lotesVivos.filter((l) => Number(l.qty_available) > 0).map((l) => ({ id: Number(l.id), producto: l.producto, label: l.label, codigo: l.batch_code, max: Number(l.qty_available) }))} />
          <ContarStockForm lotes={lotesVivos.filter((l) => l.status !== "blocked").map((l) => ({ id: Number(l.id), producto: l.producto, label: l.label, codigo: l.batch_code, fisico: Number(l.fisico_estimado) }))} />
        </div>
      ) : (
        <p className="text-xs text-coffee/70">Solo el administrador puede agregar stock.</p>
      )}

      <Section title="Lo que tienes guardado, por producto">
        <p className="text-xs text-coffee/70">
    Lo que se puede vender son las tandas en buen estado y que no han vencido.
    Lo que hay en estante incluye lo apartado por pedidos y lo que
    no se puede vender.
  </p>
        <Card>
          <ul className="divide-y divide-beige-dark text-sm text-coffee">
            {conStock.map((v) => (
              <li key={v.id} className="space-y-3 py-4">

                <div>
                  <p className="font-semibold text-forest">
                    {v.producto}
                  </p>

                  <p className="text-xs text-coffee/70">
                    {v.label} · {nombreModalidad(v.modalidad)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">

                  {[
                    ["En estante", v.fisico_estimado],
                    ["Para vender ahora", v.stock],
                    ["Apartado por pedidos", v.reservado],
                    ["No se puede vender", v.no_vendible]
                  ].map(([titulo, valor]) => (
                    <div key={titulo} className="rounded-lg bg-beige p-2">
                      <p className="text-xs text-coffee/70">
                        {titulo}
                      </p>

                      <p className="text-lg font-bold text-forest">
                        {valor}
                      </p>
                    </div>
                  ))}

                </div>

                {v.produccion_pendiente > 0 && (
                  <p className="text-sm font-semibold text-honey-dark">
                    Falta preparar: {v.produccion_pendiente}
                    {v.units_per_pack > 1 &&
                      " presentaciones"}
                  </p>
                )}

                {v.reserva_riesgo > 0 && (
                  <p className="rounded-lg bg-red-50 p-2 text-xs text-red-700">
                    Hay {v.reserva_riesgo} unidades apartadas por pedidos
                    en tandas bloqueadas o vencidas.
                  </p>
                )}

                {v.estado_producto === "published" &&
                 ["stock", "hybrid"].includes(v.modalidad) &&
                 (v.stock === 0 ||
                  (v.min_stock > 0 && v.stock <= v.min_stock)) && (
                  <p className="text-xs font-medium text-red-700">
                    {v.stock === 0
                      ? "Se acabó: ya no se puede vender"
                      : "Conviene reponer pronto"}
                  </p>
                )}

              </li>
            ))}
          </ul>
        </Card>
      </Section>

      {aEncargo.length > 0 && (
        <details className="rounded-xl border border-beige-dark bg-white p-3 text-sm text-coffee">
          <summary className="min-h-[44px] cursor-pointer font-medium text-forest">Los preparo cuando me piden ({aEncargo.length})</summary>
          <p className="mt-2 text-xs text-coffee/70">Estos productos no llevan stock. Aquí ves cuántos faltan preparar para los pedidos.</p>
          <ul className="mt-2 divide-y divide-beige-dark">
            {aEncargo.map((v) => (
              <li key={v.id} className="space-y-1 py-3">
                <p className="font-semibold text-forest">{v.producto}</p>
                <p className="text-xs text-coffee/70">{v.label} · {nombreModalidad(v.modalidad)}</p>
                <p className={v.produccion_pendiente > 0 ? "text-sm font-semibold text-honey-dark" : "text-xs text-coffee/70"}>
                  {v.produccion_pendiente > 0 ? "Falta preparar: " + v.produccion_pendiente : "Sin pedidos por preparar"}
                </p>
                {Number(v.fisico_estimado) > 0 && (
                  <p className="text-xs text-coffee/70">En estante: {v.fisico_estimado}</p>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}

      <Section title="Tandas (lo que entró o preparaste; las que vencen primero, arriba)">
        {lotes.length === 0 && <EmptyState icono={Boxes} title="Sin tandas" text="Agrega la primera tanda para empezar a controlar el stock y los vencimientos." />}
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

                <p>No se puede vender<br /><span className="text-sm font-semibold text-forest">{l.qty_available - l.disponible}</span></p>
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

      <details className="rounded-xl border border-beige-dark bg-white p-3 text-sm text-coffee">
        <summary className="min-h-[44px] cursor-pointer font-medium text-forest">Movimientos recientes ({movimientos.length})</summary>
        {movimientos.length === 0 ? (
          <p className="mt-2 text-xs text-coffee/70">Todavía no hay movimientos.</p>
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
