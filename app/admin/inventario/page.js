import MermaForm from "../../../components/admin/MermaForm";
import { usuarioActual } from "../../../lib/guard";
import { cargarInventario } from "../../../lib/services/inventario";
import { nombreModalidad } from "../../../lib/comercial.mjs";
import NuevoLoteForm from "../../../components/admin/NuevoLoteForm";
import { Boxes } from "lucide-react";
import { PageHeader, Card, Section, EmptyState, Etiqueta } from "../../../components/admin/ui";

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

export default async function AdminInventario() {
  const u = await usuarioActual();
  const { variantes, lotes } = await cargarInventario();
  const esVacio = (l) => Number(l.qty_available) === 0 && Number(l.reservado) === 0;
  const lotesVivos = lotes.filter((l) => !esVacio(l));
  const lotesVacios = lotes.filter(esVacio);
  return (
    <div className="space-y-6">
      <PageHeader title="Inventario" subtitle="Lo que tienes para vender, lo apartado y lo que falta preparar" />
      {u.role === "admin" ? (
        <NuevoLoteForm variantes={variantes} />
      ) : (
        <p className="text-xs text-coffee/70">Solo el administrador puede crear lotes.</p>
      )}

      <Section title="Lo que tienes, por producto">
        <p className="text-xs text-coffee/70">
    El disponible considera lotes activos y vigentes.
    El fisico estimado incluye las reservas y las
    existencias no vendibles.
  </p>
        <Card>
          <ul className="divide-y divide-beige-dark text-sm text-coffee">
            {variantes.map((v) => (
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
                    ["Total guardado", v.fisico_estimado],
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
                    Hay {v.reserva_riesgo} unidades reservadas
                    en lotes bloqueados o vencidos.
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

      <Section title="Lotes (una tanda preparada o comprada; los que vencen primero, arriba)">
        {lotes.length === 0 && <EmptyState icono={Boxes} title="Sin lotes" text="Crea el primer lote para empezar a controlar el stock y los vencimientos." />}
        {lotesVivos.map((l) => {
          const e = estadoLote(l);
          return (
            <Card key={l.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-forest">{l.producto} · {l.label}</p>
                  <p className="text-xs text-coffee/70">Lote {l.batch_code}</p>
                </div>
                <Etiqueta clase={e.c} punto={e.d}>{e.t}</Etiqueta>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-beige-dark pt-3 text-xs text-coffee/70">
                <p>Para vender<br /><span className="text-sm font-semibold text-forest">{l.disponible}</span></p>

                <p>Apartado<br /><span className="text-sm font-semibold text-forest">{l.reservado}</span></p>

                <p>Total guardado<br /><span className="text-sm font-semibold text-forest">{l.fisico_estimado}</span></p>

                <p>No se puede vender<br /><span className="text-sm font-semibold text-forest">{l.qty_available - l.disponible}</span></p>
                <p>Elaborado<br /><span className="text-sm font-semibold text-forest">{l.elaboracion || "-"}</span></p>
                <p>Vence<br /><span className="text-sm font-semibold text-forest">{l.vence || "-"}</span></p>
              </div>
              {l.reserva_riesgo > 0 && (
                <p className="mt-2 rounded-lg bg-red-50 p-2 text-xs text-red-700">
                  Revisar reservas de este lote antes de entregar.
                </p>
              )}

              {l.storage_notes && <p className="mt-2 text-xs text-coffee/70">{l.storage_notes}</p>}
              {l.qty_available > 0 && <MermaForm loteId={l.id} max={l.qty_available} />}
            </Card>
          );
        })}
        {lotesVacios.length > 0 && (
          <details className="rounded-xl border border-beige-dark bg-white p-3 text-sm text-coffee">
            <summary className="min-h-[44px] cursor-pointer font-medium text-forest">Lotes terminados ({lotesVacios.length})</summary>
            <ul className="mt-2 space-y-1 text-xs text-coffee/70">
              {lotesVacios.map((l) => (
                <li key={l.id}>{l.producto} · {l.label} · Lote {l.batch_code} · Vence: {l.vence || "-"}</li>
              ))}
            </ul>
          </details>
        )}
      </Section>
    </div>
  );
}
