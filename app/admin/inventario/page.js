import { usuarioActual } from "../../../lib/guard";
import { cargarInventario } from "../../../lib/services/inventario";
import NuevoLoteForm from "../../../components/admin/NuevoLoteForm";
import { PageHeader, Card, Section, EmptyState } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inventario | Admin" };

function dias(vence) {
  if (!vence) return null;
  return Math.ceil((new Date(vence + "T23:59:59") - new Date()) / 86400000);
}

function estadoLote(l) {
  if (l.status === "blocked") return { t: "Bloqueado", c: "bg-red-100 text-red-800" };
  if (l.status === "depleted") return { t: "Agotado", c: "bg-beige text-coffee" };
  const d = dias(l.vence);
  if (d === null) return { t: "Sin vencimiento", c: "bg-beige text-coffee" };
  if (d < 0) return { t: "Vencido", c: "bg-red-100 text-red-800" };
  if (d <= 7) return { t: "Vence en " + d + " d", c: "bg-amber-100 text-amber-800" };
  return { t: "Vigente", c: "bg-green-100 text-green-800" };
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
        <p className="text-xs text-coffee/70">Solo cuenta lotes activos y no vencidos. FALTA cargar el minimo de cada presentacion.</p>
        <Card>
          <ul className="divide-y divide-beige-dark text-sm text-coffee">
            {variantes.map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-2 py-2">
                <span>{v.producto} ({v.label})</span>
                <span className={"font-semibold " + (v.stock === 0 ? "text-red-700" : "text-forest")}>{v.stock}</span>
              </li>
            ))}
          </ul>
        </Card>
      </Section>

      <Section title="Lotes (vencen primero arriba)">
        {lotes.length === 0 && <EmptyState title="Sin lotes" text="Crea el primero con + Nuevo lote." />}
        {lotes.map((l) => {
          const e = estadoLote(l);
          return (
            <Card key={l.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-forest">{l.producto} · {l.label}</p>
                  <p className="text-xs text-coffee/70">Lote {l.batch_code}</p>
                </div>
                <span className={"rounded px-2 py-0.5 text-xs " + e.c}>{e.t}</span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-coffee">
                <p>Disponible<br /><span className="text-sm font-semibold">{l.qty_available} / {l.qty_initial}</span></p>
                <p>Elaboracion<br /><span className="text-sm font-semibold">{l.elaboracion || "-"}</span></p>
                <p>Vence<br /><span className="text-sm font-semibold">{l.vence || "-"}</span></p>
              </div>
              {l.storage_notes && <p className="mt-2 text-xs text-coffee/70">{l.storage_notes}</p>}
            </Card>
          );
        })}
      </Section>
    </div>
  );
}
