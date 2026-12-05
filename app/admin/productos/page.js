import Link from "next/link";
import { exigirAdmin } from "../../../lib/guard";
import { listarProductosAdmin } from "../../../lib/services/productos-admin";
import ProductoFila from "../../../components/admin/ProductoFila";
import { PageHeader, EmptyState } from "../../../components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Productos | Admin" };

export default async function AdminProductos() {
  await exigirAdmin();
  const productos = await listarProductosAdmin();
  return (
    <div className="space-y-4">
      <PageHeader title="Productos" subtitle="Prende o apaga cada producto y ordenalo con las flechas.">
        <Link href="/admin/productos/secciones" className="rounded-lg border border-beige-dark px-3 py-2 text-sm text-coffee">Secciones</Link><Link href="/admin/productos/nuevo" className="rounded-lg bg-forest px-3 py-2 text-sm text-cream">+ Nuevo producto</Link>
      </PageHeader>
      {productos.length === 0 && <EmptyState title="Sin productos" text="Crea el primero con + Nuevo producto." />}
      {productos.map((p, i) => (
        <ProductoFila key={p.id} p={p} primero={i === 0} ultimo={i === productos.length - 1} />
      ))}
    </div>
  );
}
