import { usuarioActual } from "../../../lib/guard";
import { cargarInventario, cargarMovimientos } from "../../../lib/services/inventario";
import NuevoLoteForm from "../../../components/admin/NuevoLoteForm";
import ContarStockForm from "../../../components/admin/ContarStockForm";
import PerdidaForm from "../../../components/admin/PerdidaForm";
import { Boxes, AlertTriangle, ArrowDownCircle, ArrowUpCircle, Clock, ChevronDown } from "lucide-react";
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

/* Celda con número */
function Num({ children, sub }) {
  return (
    <td className="px-3 py-3 text-right">
      <span className="text-base font-bold text-forest-dark">{children}</span>
      {sub !== undefined && sub !== null && Number(sub) > 0 && (
        <span className="ml-1 text-xs text-coffee/50">({sub})</span>
      )}
    </td>
  );
}

function Badge({ children, tipo }) {
  const cls = {
    ok: "bg-green-100 text-green-800",
    bajo: "bg-amber-100 text-amber-800",
    agotado: "bg-red-100 text-red-800",
    encargo: "bg-honey/20 text-honey-dark",
  };
  return (
    <span className={"inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold " + (cls[tipo] || cls.ok)}>
      {children}
    </span>
  );
}

function estadoVariante(v) {
  if (v.stock === 0) return <Badge tipo="agotado">Agotado</Badge>;
  if (v.min_stock > 0 && v.stock <= v.min_stock) return <Badge tipo="bajo">Bajo</Badge>;
  return <Badge tipo="ok">OK</Badge>;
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

  const thCls = "px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-coffee/50";
  const thR = "px-3 py-2 text-right text-xs font-semibold uppercase tracking-wider text-coffee/50";

  return (
    <div className="space-y-5">
      <PageHeader title="Inventario" subtitle={totalDisponible + " disponibles · " + totalReservado + " apartados"}>
        {u.role === "admin" && <Boton href="/admin/compras" variante="secundario">Compré mercadería</Boton>}
      </PageHeader>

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

      {/* ── TABLA: Stock por producto ── */}
      <Section title="Stock por producto">
        {conStock.length === 0 ? (
          <EmptyState icono={Boxes} title="Sin productos con stock" text="Agrega productos con modalidad stock o híbrido." />
        ) : (
          <Card className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-beige-dark bg-beige/30">
                    <th className={thCls}>Producto</th>
                    <th className={thR}>Stock</th>
                    <th className={thR}>Apartado</th>
                    <th className={"hidden sm:table-cell " + thR}>No vend.</th>
                    <th className={thCls + " text-center"}>Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-beige-dark">
                  {conStock.map((v) => (
                    <tr key={v.id} className="hover:bg-beige/20 transition-colors">
                      <td className="px-3 py-3">
                        <p className="font-bold text-forest-dark">{v.producto}</p>
                        <p className="text-xs text-coffee/50">{v.label}</p>
                      </td>
                      <Num>{v.stock}</Num>
                      <Num>{v.reservado}</Num>
                      <td className="hidden px-3 py-3 text-right text-sm text-coffee/60 sm:table-cell">
                        {Number(v.no_vendible) > 0 ? v.no_vendible : "—"}
                      </td>
                      <td className="px-3 py-3 text-center">{estadoVariante(v)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-beige-dark bg-beige/20">
                    <td className="px-3 py-2 text-xs font-bold uppercase text-coffee/60">Total</td>
                    <td className="px-3 py-2 text-right text-base font-bold text-forest">{totalDisponible}</td>
                    <td className="px-3 py-2 text-right text-base font-bold text-coffee/70">{totalReservado}</td>
                    <td className="hidden px-3 py-2 sm:table-cell"></td>
                    <td className="px-3 py-2"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Card>
        )}
      </Section>

      {/* ── Por encargo ── */}
      {aEncargo.length > 0 && (
        <Section title={"Por encargo (" + aEncargo.length + ")"}>
          <Card className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-beige-dark bg-beige/30">
                    <th className={thCls}>Producto</th>
                    <th className={thR}>Pendientes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-beige-dark">
                  {aEncargo.map((v) => (
                    <tr key={v.id} className="hover:bg-beige/20 transition-colors">
                      <td className="px-3 py-3">
                        <p className="font-bold text-forest-dark">{v.producto}</p>
                        <p className="text-xs text-coffee/50">{v.label}</p>
                      </td>
                      <td className="px-3 py-3 text-right">
                        {v.produccion_pendiente > 0
                          ? <Badge tipo="encargo">{v.produccion_pendiente}</Badge>
                          : <span className="text-coffee/40">0</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </Section>
      )}

      {/* ── TABLA: Tandas activas ── */}
      <Section title={"Tandas (" + lotesVivos.length + " activas)"}>
        {lotesVivos.length === 0 ? (
          <Card><p className="py-4 text-center text-sm text-coffee/60">Agrega la primera tanda para controlar stock.</p></Card>
        ) : (
          <Card className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-beige-dark bg-beige/30">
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
                      <tr key={l.id} className={"hover:bg-beige/20 transition-colors" + (l.reserva_riesgo > 0 ? " bg-red-50/50" : "")}>
                        <td className="px-3 py-3">
                          <p className="font-bold text-forest-dark">{l.producto}</p>
                          <p className="text-xs text-coffee/50">{l.label}</p>
                          <p className="text-xs text-coffee/40 sm:hidden">{l.batch_code}{l.vence ? " · " + l.vence : ""}</p>
                        </td>
                        <td className="hidden px-3 py-3 sm:table-cell">
                          <p className="font-medium text-forest-dark">{l.batch_code}</p>
                          {l.vence && <p className="text-xs text-coffee/50">Vence {l.vence}</p>}
                        </td>
                        <Num>{l.disponible}</Num>
                        <Num>{l.reservado}</Num>
                        <td className="hidden px-3 py-3 text-right text-sm font-medium text-coffee/70 sm:table-cell">{l.fisico_estimado}</td>
                        <td className="px-3 py-3 text-center">
                          <Etiqueta clase={e.c} punto={e.d}>{e.t}</Etiqueta>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {lotesVacios.length > 0 && (
          <details className="mt-3 rounded-2xl border border-beige-dark bg-white p-3">
            <summary className="min-h-[44px] cursor-pointer text-sm font-medium text-coffee/50 flex items-center gap-2">
              <ChevronDown size={16} /> Tandas terminadas ({lotesVacios.length})
            </summary>
            <ul className="mt-2 space-y-1 text-xs text-coffee/50">
              {lotesVacios.map((l) => (
                <li key={l.id}>{l.producto} · {l.label} · {l.batch_code}</li>
              ))}
            </ul>
          </details>
        )}
      </Section>

      {/* ── Acciones ── */}
      {u.role === "admin" && (
        <Section title="Acciones">
          <div className="space-y-3">
            <NuevoLoteForm variantes={variantes} />
            <PerdidaForm lotes={lotesVivos.filter((l) => Number(l.qty_available) > 0).map((l) => ({ id: Number(l.id), producto: l.producto, label: l.label, codigo: l.batch_code, max: Number(l.qty_available) }))} />
            <ContarStockForm lotes={lotesVivos.filter((l) => l.status !== "blocked").map((l) => ({ id: Number(l.id), producto: l.producto, label: l.label, codigo: l.batch_code, fisico: Number(l.fisico_estimado) }))} />
          </div>
        </Section>
      )}

      {/* ── Movimientos ── */}
      <details className="rounded-2xl border-2 border-beige-dark bg-white p-4">
        <summary className="min-h-[44px] cursor-pointer font-bold text-forest flex items-center gap-2">
          <Clock size={18} /> Movimientos recientes ({movimientos.length})
        </summary>
        {movimientos.length === 0 ? (
          <p className="mt-3 text-sm text-coffee/60">Todavía no hay movimientos.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-beige-dark">
                  <th className={thCls}>Producto</th>
                  <th className={thCls}>Tipo</th>
                  <th className={thR}>Cant.</th>
                  <th className={thCls + " hidden sm:table-cell"}>Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-dark">
                {movimientos.map((m) => {
                  const x = lineaMov(m);
                  const esNeg = x.n.startsWith("-");
                  return (
                    <tr key={m.id} className="hover:bg-beige/20 transition-colors">
                      <td className="px-3 py-2">
                        <p className="font-medium text-forest-dark">{m.producto}</p>
                        <p className="text-xs text-coffee/50">{m.label}</p>
                      </td>
                      <td className="px-3 py-2">
                        <span className={"inline-flex items-center gap-1 text-xs font-bold " + (esNeg ? "text-red-700" : "text-green-700")}>
                          {esNeg ? <ArrowDownCircle size={14} /> : <ArrowUpCircle size={14} />} {x.t}
                        </span>
                      </td>
                      <td className={"px-3 py-2 text-right font-bold " + (esNeg ? "text-red-700" : "text-green-700")}>{x.n}</td>
                      <td className="hidden px-3 py-2 text-xs text-coffee/50 sm:table-cell">{m.cuando}</td>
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
