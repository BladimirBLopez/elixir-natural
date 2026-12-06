import { ShoppingCart } from "lucide-react";
import { exigirAdmin } from "../../../lib/guard";
import { cargarCompras } from "../../../lib/services/compras";
import { cargarInventario } from "../../../lib/services/inventario";
import { fmt } from "../../../lib/catalog";
import CompraForm from "../../../components/admin/CompraForm";
import CompraAnular from "../../../components/admin/CompraAnular";
import { PageHeader, Card, Section, EmptyState, Etiqueta } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Compras | Admin" };

export default async function AdminCompras() {
  await exigirAdmin();
  const [{ compras, proveedores }, { variantes }] = await Promise.all([cargarCompras(), cargarInventario()]);
  const vigentes = compras.filter((c) => !c.voided_at);
  const total = vigentes.reduce((s, c) => s + Number(c.total), 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Compras" subtitle="Mercadería para revender. Cada compra crea su lote y sube el stock." />

      <CompraForm variantes={variantes} proveedores={proveedores} />

      <Card>
        <p className="text-xs font-medium uppercase tracking-wide text-coffee/60">Total comprado</p>
        <p className="mt-2 text-2xl font-bold text-forest">{fmt(total)}</p>
        <p className="mt-1 text-xs text-coffee/60">Sin contar las anuladas. Ultimas 50 compras.</p>
      </Card>

      <Section title="Compras">
        {compras.length === 0 && (
          <EmptyState icono={ShoppingCart} title="Sin compras" text="Registra la primera compra para subir el stock y guardar lo que te costo." />
        )}
        {compras.map((c) => (
          <Card key={c.id}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-forest">Compra {c.id}</p>
                <p className="text-xs text-coffee/70">{c.proveedor || "Sin proveedor"} · {c.fecha}</p>
                {c.usuario && <p className="text-xs text-coffee/70">Registro: {c.usuario}</p>}
              </div>
              <p className="shrink-0 text-lg font-bold text-forest">{fmt(Number(c.total))}</p>
            </div>
            <ul className="mt-3 divide-y divide-beige-dark border-t border-beige-dark text-sm text-coffee">
              {c.items.map((i, n) => (
                <li key={n} className="flex justify-between gap-2 py-2">
                  <span>{i.qty} x {i.producto} ({i.label}) · lote {i.codigo}</span>
                  <span>{fmt(i.qty * Number(i.costo))}</span>
                </li>
              ))}
            </ul>
            {c.notes && <p className="mt-2 text-xs text-coffee/70">{c.notes}</p>}
            <div className="mt-3">
              {c.voided_at ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Etiqueta clase="bg-red-100 text-red-800" punto="bg-red-500">Anulada</Etiqueta>
                  <span className="text-xs text-coffee/70">{c.void_reason}</span>
                </div>
              ) : (
                <CompraAnular id={c.id} />
              )}
            </div>
          </Card>
        ))}
      </Section>

      <Section title="Proveedores">
        {proveedores.length === 0 && <p className="text-xs text-coffee/70">Aun no hay proveedores. Se crean al registrar una compra.</p>}
        {proveedores.length > 0 && (
          <Card className="p-2">
            <ul className="divide-y divide-beige-dark text-sm text-coffee">
              {proveedores.map((p) => (
                <li key={p.id} className="flex min-h-[44px] items-center px-2 py-2">{p.name}{p.phone ? " · " + p.phone : ""}</li>
              ))}
            </ul>
          </Card>
        )}
      </Section>
    </div>
  );
}
