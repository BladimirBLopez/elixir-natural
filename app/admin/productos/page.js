import Link from "next/link";
import { exigirAdmin } from "../../../lib/guard";
import { listarProductosAdmin } from "../../../lib/services/productos-admin";
import { fmt } from "../../../lib/catalog";
import { PageHeader, Card, EmptyState } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Productos | Admin" };

const ESTADO = {
  published: { t: "Publicado", c: "bg-green-100 text-green-800" },
  draft: { t: "Borrador", c: "bg-amber-100 text-amber-800" },
  archived: { t: "Archivado", c: "bg-beige text-coffee" },
};

export default async function AdminProductos() {
  await exigirAdmin();
  const productos = await listarProductosAdmin();
  return (
    <div className="space-y-4">
      <PageHeader title="Productos" subtitle="Precios, costos, fotos y estado de cada producto."><Link href="/admin/productos/nuevo" className="rounded-lg bg-forest px-3 py-2 text-sm text-cream">+ Nuevo producto</Link></PageHeader>
      {productos.length === 0 && <EmptyState title="Sin productos" />}
      {productos.map((p) => {
        const e = ESTADO[p.status] || ESTADO.draft;
        return (
          <Card key={p.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-forest">{p.name}</p>
                <p className="text-xs text-coffee/70">Orden {p.sort_order}{p.requires_cold_chain ? " · Cadena de frio" : ""}{p.featured ? " · Destacado" : ""}</p>
              </div>
              <span className={"rounded px-2 py-0.5 text-xs " + e.c}>{e.t}</span>
            </div>
            <ul className="mt-2 space-y-1 text-sm text-coffee">
              {p.variantes.map((v) => (
                <li key={v.id} className={"flex justify-between gap-2" + (v.active ? "" : " opacity-50")}>
                  <span>{v.label}{v.active ? "" : " (inactiva)"} <span className="text-xs opacity-60">costo {fmt(Number(v.cost))} · min {v.min_stock}</span></span>
                  <span className="font-semibold">{fmt(Number(v.price))}</span>
                </li>
              ))}
            </ul>
            <Link href={"/admin/productos/" + p.id} className="mt-3 inline-block text-sm text-honey-dark">Editar</Link>
          </Card>
        );
      })}
    </div>
  );
}
