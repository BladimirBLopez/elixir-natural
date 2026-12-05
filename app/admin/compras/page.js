import { exigirAdmin } from "../../../lib/guard";
import { cargarCompras } from "../../../lib/services/compras";
import { cargarInventario } from "../../../lib/services/inventario";
import { fmt } from "../../../lib/catalog";
import CompraForm from "../../../components/admin/CompraForm";
import CompraAnular from "../../../components/admin/CompraAnular";
import { PageHeader, Card, Section, EmptyState } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Compras | Admin" };

export default async function AdminCompras() {
  await exigirAdmin();
  const [{ compras, proveedores }, { variantes }] = await Promise.all([cargarCompras(), cargarInventario()]);
  const vigentes = compras.filter((c) => !c.voided_at);
  const total = vigentes.reduce((s, c) => s + Number(c.total), 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Compras" subtitle="Mercaderia para revender. Cada compra crea su lote y sube el stock." />
      <CompraForm variantes={variantes} proveedores={proveedores} />

      <Card>
        <p className="text-xs text-coffee/70">Total comprado (sin anuladas, ultimas 50)</p>
        <p className="mt-1 text-xl font-semibold text-forest">{fmt(total)}</p>
      </Card>

      <Section title="Compras">
        {compras.length === 0 && <EmptyState title="Sin compras" text="Registra la primera con + Nueva compra." />}
        {compras.map((c) => (
          <Card key={c.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-forest">Compra {c.id}</p>
                <p className="text-xs text-coffee/70">{c.proveedor || "Sin proveedor"} · {c.fecha}</p>
                {c.usuario && <p className="text-xs text-coffee/70">Registro: {c.usuario}</p>}
              </div>
              <p className="font-semibold text-forest">{fmt(Number(c.total))}</p>
            </div>
            <ul className="mt-2 space-y-1 text-sm text-coffee">
              {c.items.map((i, n) => (
                <li key={n} className="flex justify-between gap-2">
                  <span>{i.qty} x {i.producto} ({i.label}) · lote {i.codigo}</span>
                  <span>{fmt(i.qty * Number(i.costo))}</span>
                </li>
              ))}
            </ul>
            {c.notes && <p className="mt-2 text-xs text-coffee/70">{c.notes}</p>}
            <div className="mt-3">
              {c.voided_at ? (
                <p className="rounded bg-red-100 px-2 py-1 text-xs text-red-800">Anulada: {c.void_reason}</p>
              ) : (
                <CompraAnular id={c.id} />
              )}
            </div>
          </Card>
        ))}
      </Section>

      <Section title="Proveedores">
        {proveedores.length === 0 && <p className="text-xs text-coffee/70">FALTA: proveedores reales. Se crean al registrar una compra.</p>}
        <ul className="space-y-1 text-sm text-coffee">
          {proveedores.map((p) => (<li key={p.id}>{p.name}{p.phone ? " · " + p.phone : ""}</li>))}
        </ul>
      </Section>
    </div>
  );
}
