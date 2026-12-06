import { usuarioActual } from "../../../lib/guard";
import { cargarInventario } from "../../../lib/services/inventario";
import NuevoLoteForm from "../../../components/admin/NuevoLoteForm";
import { Boxes } from "lucide-react";
import { PageHeader, Card, Section, EmptyState, Etiqueta } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inventario | Admin" };

function dias(vence) {
  if (!vence) return null;
  return Math.ceil((new Date(vence + "T23:59:59") - new Date()) / 86400000);
}

function estadoLote(l) {
  if (l.status === "blocked") return { t: "Bloqueado", c: "bg-red-100 text-red-800", d: "bg-red-500" };
  if (l.status === "depleted") return { t: "Agotado", c: "bg-beige text-coffee", d: "bg-coffee/50" };
  const d = dias(l.vence);
  if (d === null) return { t: "Sin vencimiento", c: "bg-beige text-coffee", d: "bg-coffee/50" };
  if (d < 0) return { t: "Vencido", c: "bg-red-100 text-red-800", d: "bg-red-500" };
  if (d <= 7) return { t: "Vence en " + d + " d", c: "bg-amber-100 text-amber-800", d: "bg-amber-500" };
  return { t: "Vigente", c: "bg-green-100 text-green-800", d: "bg-green-500" };
}

export default async function AdminInventario() {
  const u = await usuarioActual();
  const { variantes, lotes } = await cargarInventario();
  return (
    <div className="space-y-6">
      <PageHeader title="Inventario" subtitle="Stock real por presentacion" />
      {u.role === "admin" ? (
        <NuevoLoteForm variantes={variantes} />
      ) : (
        <p className="text-xs text-coffee/70">Solo el administrador puede crear lotes.</p>
      )}

      <Section title="Stock disponible">
        <p className="text-xs text-coffee/70">Solo cuenta lotes activos y no vencidos. Puedes poner "Avísame cuando queden menos de" en cada producto.</p>
        <Card>
          <ul className="divide-y divide-beige-dark text-sm text-coffee">
            {variantes.map((v) => (
              <li key={v.id} className="flex min-h-[44px] items-center gap-3 py-2">
                <span className={"h-2.5 w-2.5 shrink-0 rounded-full " + (v.stock === 0 ? "bg-red-500" : "bg-green-500")} />
                <span className="min-w-0 flex-1">{v.producto} ({v.label})</span>
                <span className={"text-base font-bold " + (v.stock === 0 ? "text-red-700" : "text-forest")}>{v.stock}</span>
              </li>
            ))}
          </ul>
        </Card>
      </Section>

      <Section title="Lotes (vencen primero arriba)">
        {lotes.length === 0 && <EmptyState icono={Boxes} title="Sin lotes" text="Crea el primer lote para empezar a controlar el stock y los vencimientos." />}
        {lotes.map((l) => {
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
                <p>Disponible<br /><span className="text-sm font-semibold text-forest">{l.qty_available} / {l.qty_initial}</span></p>
                <p>Elaboracion<br /><span className="text-sm font-semibold text-forest">{l.elaboracion || "-"}</span></p>
                <p>Vence<br /><span className="text-sm font-semibold text-forest">{l.vence || "-"}</span></p>
              </div>
              {l.storage_notes && <p className="mt-2 text-xs text-coffee/70">{l.storage_notes}</p>}
            </Card>
          );
        })}
      </Section>
    </div>
  );
}
