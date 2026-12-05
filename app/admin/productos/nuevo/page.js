import Link from "next/link";
import { exigirAdmin } from "../../../../lib/guard";
import ProductoNuevo from "../../../../components/admin/ProductoNuevo";
import { getCategories } from "../../../../lib/catalog";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nuevo producto | Admin" };

export default async function NuevoProducto() {
  await exigirAdmin();
  const categories = await getCategories();
  return (
    <div className="space-y-4">
      <Link href="/admin/productos" className="text-sm text-coffee">&larr; Productos</Link>
      <h1 className="font-serif text-2xl text-forest">Nuevo producto</h1>
      <ProductoNuevo categories={categories} />
    </div>
  );
}
